from datetime import date, timedelta

from django.db.models import Sum
from rest_framework.response import Response
from rest_framework.views import APIView

from nutrition.models import MealEntry
from tracking.models import ExerciseEntry, WeightLog

from . import health, limits, plan
from .models import Goal, Profile


class PlanView(APIView):
    """Micro plan del día `?date=` (hoy por defecto): rango de kcal, ajuste
    por el ejercicio registrado, reparto por comida, proyección a la meta y
    avance de los últimos 7 días."""

    def get(self, request):
        day = limits.parse_date_param(request.query_params.get("date")) or date.today()
        profile, _ = Profile.objects.get_or_create(user=request.user)
        if not profile.is_complete:
            return Response({"detail": "Completa tu perfil para ver tu plan."}, status=409)

        weight = float(profile.current_weight_kg)
        age = health.age_from_birthdate(profile.birth_date, today=day)
        try:
            bmr = health.bmr_mifflin(weight, float(profile.height_cm), age, profile.sex)
        except ValueError:
            return Response({"detail": "Completa tu perfil para ver tu plan."}, status=409)
        tdee = health.tdee(bmr, profile.activity_level)
        pace = float(profile.weekly_pace_kg) if profile.goal == Goal.LOSE else 0.0
        target = health.daily_calorie_target(tdee, bmr, profile.goal, pace)
        kcal_range = plan.calorie_range(target, bmr)

        exercise_kcal = (
            ExerciseEntry.objects.filter(user=request.user, date=day).aggregate(
                total=Sum("calories_kcal")
            )["total"]
            or 0
        )
        credit = plan.exercise_credit_kcal(exercise_kcal, profile.exercise_credit_pct)

        projection = None
        if profile.goal == Goal.LOSE:
            projection = plan.project_goal(
                weight_kg=weight,
                target_weight_kg=float(profile.target_weight_kg),
                height_cm=float(profile.height_cm),
                age=age,
                sex=profile.sex,
                activity_level=profile.activity_level,
                weekly_pace_kg=pace,
                today=day,
            )

        return Response(
            {
                "date": day,
                "target_kcal": target,
                "range": kcal_range,
                "exercise": {
                    "kcal_logged": exercise_kcal,
                    "credit_pct": profile.exercise_credit_pct,
                    "credit_kcal": credit,
                },
                "target_with_exercise": target + credit,
                "meals": plan.meal_split(kcal_range, profile.meals_per_day),
                "projection": projection,
                "week": self._week(request.user, day, pace),
            }
        )

    @staticmethod
    def _week(user, day, pace):
        start = day - timedelta(days=6)
        per_day = (
            MealEntry.objects.filter(user=user, date__range=(start, day))
            .values("date")
            .annotate(kcal=Sum("kcal"))
        )
        days_logged = len(per_day)
        avg_kcal = round(sum(float(d["kcal"]) for d in per_day) / days_logged) if days_logged else None

        logs = WeightLog.objects.filter(user=user, date__lte=day).order_by("-date")
        latest = logs.first()
        before = logs.filter(date__lte=day - timedelta(days=7)).first()
        change = None
        if latest and before:
            change = round(float(latest.weight_kg) - float(before.weight_kg), 1)

        return {
            "start": start,
            "end": day,
            "days_logged": days_logged,
            "avg_kcal": avg_kcal,
            "weight_change_kg": change,
            "weight_from": before.date if before else None,
            "weight_to": latest.date if latest and before else None,
            "expected_change_kg": round(-pace, 2) if pace else 0,
        }
