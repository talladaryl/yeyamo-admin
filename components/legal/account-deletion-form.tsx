"use client";

import { useCallback, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { TurnstileWidget, TURNSTILE_UNAVAILABLE_MESSAGE, isTurnstileConfigured } from "@/components/auth/turnstile-widget";
import { DELETION_ENDPOINTS, SUPPORT_EMAIL } from "@/lib/legal/legal-links";

/**
 * W.1 — le formulaire public de suppression de compte.
 *
 * <p>Il implémente le contrat de `deploy/store/pages-publiques.md`, sans rien y
 * ajouter. Les deux routes qu'il appelle sont dans yeyamo-api
 * (`AccountDeletionController`), et elles sont ÉTEINTES tant que
 * `ACCOUNT_DELETION_WEB_ENABLED` vaut `false` : elles répondent alors 404, ce que
 * ce formulaire traduit par un message d'indisponibilité, pas par une erreur.</p>
 *
 * <p><strong>Le message invariable.</strong> La première étape affiche toujours la
 * même phrase, que l'adresse ait un compte ou non. Le serveur rend 202 dans tous
 * les cas — adresse inconnue, compte partenaire, compte déjà parti — et cette page
 * ne doit surtout pas être plus précise : elle deviendrait un annuaire permettant
 * de vérifier qu'une adresse est inscrite sur YeYamo.</p>
 *
 * <p><strong>Rien n'est conservé dans le navigateur.</strong> Aucun stockage
 * persistant, aucun stockage de session, aucun cookie : l'adresse et le code ne
 * vivent que dans l'état React, le temps de la page. Et aucun des deux n'entre
 * dans une URL — le formulaire ne navigue pas, il appelle `fetch`. Une adresse
 * dans une barre d'adresse se retrouve dans l'historique, dans les journaux du
 * serveur et dans l'en-tête `Referer`. Le test de W.1 vérifie l'absence de ces
 * trois mécanismes en lisant ce fichier : ne les nomme pas, même en commentaire.</p>
 *
 * <p>`credentials` reste à sa valeur par défaut (`same-origin`) alors que l'appel
 * est vers une AUTRE origine : aucun cookie ne part. C'est ce que la configuration
 * CORS de la passerelle impose de toute façon (W.2), et c'est juste — ces routes
 * n'ont pas de session.</p>
 */

type Step = "email" | "code" | "done";

/** Les codes d'erreur du contrat, et ce qu'on en dit. */
const MESSAGES: Readonly<Record<string, string>> = {
  OTP_INVALID: "Ce code n’est pas valide.",
  OTP_MAX_ATTEMPTS: "Trop de tentatives. Demandez un nouveau code.",
  ANTIBOT_FAILED: "La vérification anti-robot a échoué. Rechargez la page et réessayez.",
  NOT_FOUND:
    "La suppression depuis le web n’est pas encore ouverte. Vous pouvez supprimer votre compte depuis l’application YeYamo, ou nous écrire.",
};

const NETWORK_ERROR =
  "La connexion n’a pas abouti. Vérifiez votre accès à Internet puis réessayez.";
const UNEXPECTED_ERROR =
  "Une erreur est survenue de notre côté. Réessayez dans quelques instants.";

/** Le message de l'étape 1, identique dans tous les cas. Voir le commentaire plus haut. */
const INVARIANT_NOTICE =
  "Si un compte YeYamo est associé à cette adresse, un code de confirmation vient de vous être envoyé. Il est valable quelques minutes.";

function messageFor(status: number, code: string | undefined): string {
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (status === 404) return MESSAGES.NOT_FOUND;
  if (status === 429) return MESSAGES.OTP_MAX_ATTEMPTS;
  return UNEXPECTED_ERROR;
}

async function errorCodeOf(response: Response): Promise<string | undefined> {
  try {
    const body = (await response.json()) as { code?: unknown };
    return typeof body.code === "string" ? body.code : undefined;
  } catch {
    return undefined;
  }
}

/**
 * F6.3.2. Le formulaire ne part JAMAIS sans jeton anti-robot.
 *
 * <p><strong>La cause racine.</strong> Le bouton d'envoi se désactivait sur
 * `busy || email.trim() === ""` — rien sur Turnstile. Quand
 * `NEXT_PUBLIC_TURNSTILE_SITE_KEY` est vide dans le paquet, le composant rendait
 * un simple avertissement et le bouton restait actif : la demande partait avec
 * `turnstileToken` à la chaîne vide, et c'est la passerelle qui la refusait, par
 * une erreur que la personne ne pouvait pas comprendre. Or une clé vide est
 * exactement ce qui se produisait dans l'image publiée, puisque le compose ne
 * transmettait pas cette variable à la construction (F6.3.1).</p>
 *
 * <p>La clé est lue UNE fois, au rendu : c'est une valeur figée dans le paquet,
 * elle ne peut pas changer pendant la vie de la page.</p>
 */
export function AccountDeletionForm({ nonce }: { nonce?: string }) {
  const turnstileReady = isTurnstileConfigured();
  const emailId = useId();
  const codeId = useId();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const fail = useCallback((message: string) => {
    setError(message);
    // Le message est annoncé par `role="alert"` ; le focus l'amène aussi sous les
    // yeux de qui navigue au clavier sur un écran long.
    window.requestAnimationFrame(() => errorRef.current?.focus());
  }, []);

  const onToken = useCallback((token: string) => setTurnstileToken(token), []);

  async function requestCode(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(DELETION_ENDPOINTS.request, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), turnstileToken }),
      });
      if (response.status === 202 || response.ok) {
        setStep("code");
        return;
      }
      fail(messageFor(response.status, await errorCodeOf(response)));
    } catch {
      fail(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(DELETION_ENDPOINTS.confirm, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      if (response.ok) {
        const body = (await response.json()) as { scheduledAt?: unknown };
        setScheduledAt(typeof body.scheduledAt === "string" ? body.scheduledAt : null);
        setStep("done");
        return;
      }
      fail(messageFor(response.status, await errorCodeOf(response)));
    } catch {
      fail(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <ol className="legal-steps" aria-label="Étapes">
        <li className={step === "email" ? "legal-step-current" : undefined}>1. Votre adresse</li>
        <li aria-hidden="true">·</li>
        <li className={step === "code" ? "legal-step-current" : undefined}>2. Le code reçu</li>
        <li aria-hidden="true">·</li>
        <li className={step === "done" ? "legal-step-current" : undefined}>3. Confirmation</li>
      </ol>

      {error ? (
        <div
          className="legal-alert legal-alert-error"
          role="alert"
          tabIndex={-1}
          ref={errorRef}
        >
          <AlertCircle size={18} aria-hidden="true" /> {error}
        </div>
      ) : null}

      {step === "email" ? (
        <form className="legal-form" onSubmit={requestCode} noValidate>
          <div className="legal-field">
            <label htmlFor={emailId}>Adresse e-mail de votre compte</label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={`${emailId}-hint`}
            />
            <p className="legal-hint" id={`${emailId}-hint`}>
              Nous envoyons un code de confirmation à cette adresse. Elle n’est pas enregistrée
              sur cette page.
            </p>
          </div>

          <TurnstileWidget
            action="delete_account"
            onToken={onToken}
            nonce={nonce}
            unavailableMessage={TURNSTILE_UNAVAILABLE_MESSAGE}
          />

          <button
            className="legal-button"
            type="submit"
            disabled={busy || email.trim() === "" || !turnstileReady}
          >
            {busy ? <Loader2 size={18} aria-hidden="true" /> : null}
            {busy ? " Envoi en cours…" : "Recevoir un code"}
          </button>
        </form>
      ) : null}

      {step === "code" ? (
        <form className="legal-form" onSubmit={confirmCode} noValidate>
          <div className="legal-alert legal-alert-info" role="status">
            {INVARIANT_NOTICE}
          </div>

          <div className="legal-field">
            <label htmlFor={codeId}>Code à six chiffres</label>
            <input
              id={codeId}
              name="code"
              className="legal-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>

          <button className="legal-button" type="submit" disabled={busy || code.length !== 6}>
            {busy ? " Vérification…" : "Confirmer la suppression"}
          </button>
          <button
            className="legal-button legal-button-quiet"
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            Changer d’adresse
          </button>
        </form>
      ) : null}

      {step === "done" ? (
        <div className="legal-done">
          <div className="legal-alert legal-alert-info" role="status">
            <CheckCircle2 size={18} aria-hidden="true" /> Votre demande est enregistrée.
          </div>
          {scheduledAt ? (
            <p className="legal-date">
              Suppression prévue le{" "}
              {new Intl.DateTimeFormat("fr-FR", {
                dateStyle: "long",
                timeZone: "Africa/Douala",
              }).format(new Date(scheduledAt))}
              .
            </p>
          ) : null}
          <p>
            Jusqu’à cette date, votre compte est désactivé et vos contenus ne sont plus visibles,
            mais rien n’est détruit. <strong>Il vous suffit de vous reconnecter dans
            l’application YeYamo avant cette date pour tout annuler.</strong>
          </p>
          <p>
            Après cette date, vos informations sont effacées. Vos réservations, vos billets et
            vos commandes sont conservés pour des raisons comptables ; les lieux que vous avez
            suggérés et vos contributions culturelles restent publiés, sans votre nom.
          </p>
        </div>
      ) : null}

      {/* La consigne destinée aux comptes partenaires. Elle s'affiche pour TOUT LE
          MONDE, à toutes les étapes : le serveur refuse un compte partenaire sans
          le dire, et cette page ne doit pas le dire non plus. */}
      <aside className="legal-partner-notice">
        <strong>Vous gérez un établissement, un événement ou une boutique sur YeYamo ?</strong>{" "}
        Écrivez à <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : la suppression d’un
        compte partenaire se fait avec notre aide, parce qu’elle touche vos réservations, vos
        billets et vos offres en cours.
      </aside>
    </div>
  );
}
