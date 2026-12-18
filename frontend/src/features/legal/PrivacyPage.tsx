import { ArrowLeft, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/ThemeToggle'
import { PRIVACY_POLICY_VERSION } from './policy'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="display text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-ink/90">{children}</div>
    </section>
  )
}

export function PrivacyPage() {
  const navigate = useNavigate()
  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Volver"
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition hover:text-ink"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="display text-2xl font-semibold text-ink">Política de privacidad</h1>
        </div>
        <ThemeToggle />
      </header>

      <main>
        <p className="flex gap-2 rounded-xl bg-honey/15 px-3 py-2.5 text-sm text-ink">
          <TriangleAlert size={16} strokeWidth={2.25} className="mt-0.5 shrink-0" />
          Borrador pendiente de revisión legal y de completar los datos del responsable antes de
          publicar la app.
        </p>
        <p className="mt-3 text-xs text-muted">Versión {PRIVACY_POLICY_VERSION}</p>

        <Block title="Quién trata tus datos">
          <p>
            Responsable: <strong>[pendiente: nombre e identificación del responsable]</strong>.
            Contacto para ejercer tus derechos: <strong>[pendiente: correo de atención]</strong>.
          </p>
        </Block>

        <Block title="Qué datos tratamos">
          <p>
            <strong>Cuenta:</strong> correo, nombre y contraseña (guardada cifrada, nunca en texto).
          </p>
          <p>
            <strong>Datos de salud</strong>, que la Ley 1581 de 2012 considera sensibles: sexo
            biológico, fecha de nacimiento, estatura, peso y peso meta, nivel de actividad, comidas,
            agua, ejercicio, dieta y metas de sueño.
          </p>
        </Block>

        <Block title="Para qué">
          <p>
            Solo para calcular tus cifras orientativas (IMC, metabolismo, calorías) y mostrarte tu
            progreso. No vendemos tus datos ni los usamos para publicidad. Latido no es una
            herramienta médica.
          </p>
        </Block>

        <Block title="Tu autorización">
          <p>
            Como son datos sensibles, no estás obligado a autorizar su tratamiento. Sin ellos, Latido
            no puede calcular nada, por eso te pedimos la autorización expresa al crear la cuenta y
            cada vez que cambie esta política. Puedes revocarla borrando tu cuenta.
          </p>
        </Block>

        <Block title="Con quién los compartimos">
          <p>
            Al buscar un alimento, el texto de la búsqueda se envía a Open Food Facts, sin tu nombre
            ni tu correo.
          </p>
          <p>
            <strong>Fotos de comida (opcional, con autorización aparte):</strong> si registras con una
            foto, la imagen se envía a Gemini, de Google LLC (Estados Unidos), para estimar qué
            alimentos hay y cuántos gramos. Se reduce y se le quitan los metadatos (como la ubicación)
            antes de enviarla; no va tu nombre, tu correo ni otro dato tuyo, y Latido no la guarda.
            Mientras Latido use la versión gratuita de Gemini, Google puede usar esas imágenes para
            mejorar sus productos y personas de Google pueden revisarlas. Toma la foto solo del plato.
            Puedes revocar esta autorización en Ajustes cuando quieras; registrar a mano funciona
            siempre.
          </p>
          <p>Nadie más recibe tus datos.</p>
        </Block>

        <Block title="Tus derechos">
          <p>
            Puedes conocer, actualizar, rectificar y suprimir tus datos, revocar la autorización y
            presentar quejas ante la Superintendencia de Industria y Comercio. Desde{' '}
            <strong>Ajustes</strong> puedes editar tu perfil, descargar todos tus datos y borrar tu
            cuenta. El borrado elimina la cuenta y todos sus registros de inmediato.
          </p>
        </Block>

        <Block title="Seguridad y conservación">
          <p>
            Los datos viajan cifrados (HTTPS) y la sesión se puede revocar. Los guardamos mientras
            tengas la cuenta. Latido es solo para personas de 18 años o más.
          </p>
        </Block>
      </main>
    </div>
  )
}
