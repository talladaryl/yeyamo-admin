import type { ResourceContent, PublicLocale } from "./resource-content";

/**
 * Le contenu de `/suppression-compte`, en français et en anglais (R2 lot C).
 *
 * <p>Google Play exige, depuis 2023, une page accessible **sans installer
 * l'application** qui explique comment supprimer son compte et ce qu'il advient des
 * données. Son absence est un motif de rejet.</p>
 *
 * <p><strong>Chaque fait de cette page est relevé dans le code</strong> — le délai de
 * grâce, la façon d'annuler, ce qui est supprimé, ce qui est anonymisé, ce qui est
 * conservé et pourquoi. Le tableau de référence est dans `RAPPORT_R2.md`, section C.1.a.
 * Aucune durée n'est inventée : là où le code n'en définit aucune, la page le dit.</p>
 *
 * <p>Deux points méritent d'être nommés d'emblée, parce qu'ils surprennent :</p>
 * <ul>
 *   <li>un compte **partenaire** ne peut pas être supprimé depuis l'application —
 *       `AccountDeletionService.assertNotPartner()` répond 409. La page lui donne donc un
 *       chemin réel au lieu de le laisser devant un refus ;</li>
 *   <li>certaines données **restent** après l'effacement, et ce n'est pas un oubli : un
 *       message supprimé effacerait la conversation des autres participants.</li>
 * </ul>
 *
 * <p>Même forme que `privacyContent` : le rendu passe par le même composant, donc la mise
 * en page, le sommaire et le pied de page sont ceux des autres pages publiques.</p>
 */
export const accountDeletionContent: Record<PublicLocale, ResourceContent> = {
  fr: {
    title: "Supprimer mon compte YeYamo",
    intro:
      "YeYamo est édité par YeYamo, Yaoundé, Cameroun. Cette page explique comment supprimer votre compte, depuis l’application ou sans elle, ce qui est effacé, ce qui est conservé et pendant combien de temps.",
    sections: [
      {
        id: "application",
        title: "1. Supprimer mon compte depuis l’application",
        paragraphs: [
          "Le chemin le plus court passe par l’application YeYamo, installée sur votre téléphone. La suppression se fait en trois étapes et demande la confirmation d’un code envoyé à l’adresse de votre compte.",
        ],
        steps: [
          "Ouvrez l’application YeYamo et connectez-vous.",
          "Touchez votre photo de profil, puis « Réglages ».",
          "Dans la section « Compte », touchez « Désactiver / Supprimer le compte ». Le même écran est accessible par « Sécurité du compte », puis « Supprimer le compte ».",
          "Indiquez, si vous le souhaitez, la raison de votre départ — c’est facultatif et cela ne change rien à la suppression.",
          "Saisissez le code reçu par e-mail, puis confirmez.",
        ],
      },
      {
        id: "sans-application",
        title: "2. Supprimer mon compte sans l’application",
        paragraphs: [
          "Si vous avez désinstallé l’application, si vous ne pouvez plus vous connecter, ou si votre compte est rattaché à un espace partenaire, écrivez-nous.",
          "Envoyez un message à support@yeyamo.com depuis l’adresse e-mail de votre compte YeYamo, avec « Suppression de compte » comme objet. Nous avons besoin que le message vienne de cette adresse : c’est ainsi que nous vérifions que la demande est bien la vôtre. N’envoyez aucun mot de passe ni code de connexion.",
          "Nous accusons réception sous 7 jours et traitons la demande sous 30 jours au plus. Si nous avons besoin d’une vérification supplémentaire, nous vous le disons dans notre réponse, et nous ne demandons que ce qui est proportionné à cette vérification.",
        ],
      },
      {
        id: "delai",
        title: "3. Le délai de 30 jours, et comment annuler",
        paragraphs: [
          "Dès votre confirmation, le compte est désactivé : vous êtes déconnecté de tous vos appareils, votre profil n’apparaît plus, et les notifications cessent immédiatement.",
          "L’effacement définitif a lieu 30 jours plus tard. Pendant ces 30 jours, il suffit de vous reconnecter avec vos identifiants habituels pour annuler la suppression : votre compte reprend sa place, intact. L’écran de connexion vous le propose aussi explicitement.",
          "Passé ce délai, l’effacement est définitif et nous ne pouvons pas revenir en arrière.",
          "Une précision technique, parce qu’elle est visible : une session déjà ouverte peut continuer de fonctionner jusqu’à 30 minutes après la demande, le temps que son jeton d’accès expire de lui-même.",
        ],
      },
      {
        id: "efface",
        title: "4. Ce qui est effacé",
        paragraphs: [
          "Au terme des 30 jours, les éléments suivants sont supprimés, sans conservation :",
          "Mot de passe et numéro de téléphone. Comptes Google ou Apple liés à votre compte YeYamo. Codes de connexion à usage unique. Sessions et jetons de rafraîchissement.",
          "Vos photos et vos vidéos, y compris les fichiers eux-mêmes et leurs vignettes, retirés de notre stockage de fichiers.",
          "Vos publications. Vos « j’aime », favoris, partages et enregistrements. Vos abonnements, vos blocages et vos sourdines, dans les deux sens.",
          "Votre appartenance aux conversations. Vos participations aux sorties à venir et vos invitations.",
          "Vos jetons de notification — retirés dès la demande, pas au bout des 30 jours — vos préférences de notification et les notifications reçues.",
        ],
      },
      {
        id: "conserve",
        title: "5. Ce qui est conservé, et pourquoi",
        paragraphs: [
          "Certains éléments restent après l’effacement. Ce n’est pas un oubli : les supprimer effacerait le contenu d’autres personnes. Dans tous les cas, votre nom est remplacé par « Compte supprimé », votre photo et votre biographie sont retirées, et rien ne permet plus de vous identifier.",
          "Vos messages, dans les conversations auxquelles vous avez participé. Les supprimer détruirait la conversation de tous les autres participants.",
          "Vos commentaires et vos avis. Un commentaire fait partie d’un échange : il reste lisible, sous « Compte supprimé ».",
          "Les sorties passées que vous avez créées, pour ceux qui y étaient. Les sorties à venir, elles, sont annulées, et les participants sont prévenus.",
          "Les révisions de recette que vous avez proposées et qui ont été approuvées ou rejetées : une recette publiée en descend, et l’effacer effacerait l’origine d’un contenu que d’autres lisent. Vos révisions en cours, elles, sont supprimées.",
          "Les certificats d’authenticité d’une œuvre que vous avez vendue. Ils sont la preuve pour l’acheteur, pas seulement pour vous.",
          "Une ligne technique minimale, sans adresse e-mail réelle ni mot de passe, qui garde la trace que ce compte a existé. Elle existe pour une raison précise : que l’adresse redevienne libre, et que vous puissiez vous réinscrire avec la même.",
        ],
      },
      {
        id: "partenaire",
        title: "6. Si vous êtes partenaire",
        paragraphs: [
          "Un compte rattaché à un espace partenaire ne peut pas être supprimé depuis l’application. L’application vous l’indique explicitement plutôt que de supprimer à moitié.",
          "La raison est la suivante : un espace partenaire porte des engagements envers d’autres personnes — des réservations, des billets déjà remis, des événements annoncés. Les dénouer demande de vérifier qu’aucun client ne reste sans réponse.",
          "Écrivez à support@yeyamo.com, depuis l’adresse de votre compte, avec « Suppression de compte » comme objet. Nous traitons ensemble, dans l’ordre : vos réservations et vos billets en cours, la fermeture de vos offres et de vos événements, puis la suppression du compte. Nous vous indiquons à chaque étape ce qui reste à faire.",
          "Vos pièces d’identité, transmises pour la vérification de votre espace partenaire, sont conservées aussi longtemps que cet espace existe. Elles ne sont jamais publiques, elles ne sont consultables que par un administrateur YeYamo, et chaque consultation est enregistrée. Elles sont supprimées à la fermeture de votre espace ; vous pouvez aussi en demander la suppression par le même message.",
        ],
      },
      {
        id: "questions",
        title: "7. Une question sur cette page",
        paragraphs: [
          "Écrivez à support@yeyamo.com. Indiquez « Suppression de compte » dans l’objet et précisez, si vous le pouvez, l’adresse associée à votre compte : cela nous permet de retrouver votre dossier.",
          "La politique de confidentialité détaille les catégories de données, les finalités et vos droits.",
        ],
      },
    ],
  },
  en: {
    title: "Delete my YeYamo account",
    intro:
      "YeYamo is published by YeYamo, Yaoundé, Cameroon. This page explains how to delete your account, with or without the app, what is erased, what is kept and for how long.",
    sections: [
      {
        id: "application",
        title: "1. Deleting your account from the app",
        paragraphs: [
          "The shortest route is through the YeYamo app on your phone. Deletion takes three steps and requires a code sent to your account email address.",
        ],
        steps: [
          "Open the YeYamo app and sign in.",
          "Tap your profile picture, then “Settings”.",
          "Under “Account”, tap “Deactivate / Delete account”. The same screen is also reachable through “Account security”, then “Delete account”.",
          "Optionally tell us why you are leaving — this is optional and changes nothing about the deletion.",
          "Enter the code you received by email, then confirm.",
        ],
      },
      {
        id: "sans-application",
        title: "2. Deleting your account without the app",
        paragraphs: [
          "If you have uninstalled the app, can no longer sign in, or your account is linked to a partner space, write to us instead.",
          "Email support@yeyamo.com from the email address of your YeYamo account, with “Suppression de compte” as the subject. We need the message to come from that address: that is how we verify the request is yours. Do not send any password or sign-in code.",
          "We acknowledge your request within 7 days and complete it within 30 days at most. If further verification is needed we say so in our reply, and we ask only for what is proportionate to that verification.",
        ],
      },
      {
        id: "delai",
        title: "3. The 30-day period, and how to cancel",
        paragraphs: [
          "As soon as you confirm, the account is deactivated: you are signed out on every device, your profile stops appearing, and notifications stop immediately.",
          "Permanent erasure happens 30 days later. During those 30 days, simply signing in again with your usual credentials cancels the deletion: your account comes back intact. The sign-in screen also offers this explicitly.",
          "After that period the erasure is permanent and cannot be reversed.",
          "One technical detail, because it is visible: a session already open may keep working for up to 30 minutes after the request, until its access token expires on its own.",
        ],
      },
      {
        id: "efface",
        title: "4. What is erased",
        paragraphs: [
          "After 30 days the following is deleted, with nothing kept:",
          "Password and phone number. Google or Apple accounts linked to your YeYamo account. One-time sign-in codes. Sessions and refresh tokens.",
          "Your photos and videos, including the files themselves and their thumbnails, removed from our file storage.",
          "Your posts. Your likes, favourites, shares and saves. Your follows, blocks and mutes, in both directions.",
          "Your membership of conversations. Your attendance of upcoming outings and your invitations.",
          "Your push notification tokens — removed as soon as you request deletion, not after 30 days — your notification preferences and the notifications you received.",
        ],
      },
      {
        id: "conserve",
        title: "5. What is kept, and why",
        paragraphs: [
          "Some items remain after erasure. This is not an oversight: deleting them would erase other people’s content. In every case your name is replaced with “Deleted account”, your picture and biography are removed, and nothing identifies you any more.",
          "Your messages, in the conversations you took part in. Deleting them would destroy the conversation for every other participant.",
          "Your comments and reviews. A comment is part of an exchange: it stays readable, under “Deleted account”.",
          "Past outings you created, for the people who attended. Upcoming outings are cancelled instead, and attendees are notified.",
          "Recipe revisions you submitted that were approved or rejected: a published recipe descends from one, and erasing it would erase the origin of content other people read. Revisions still in progress are deleted.",
          "Authenticity certificates for artwork you sold. They are evidence for the buyer, not only for you.",
          "A minimal technical record, with no real email address and no password, keeping the fact that this account existed. It exists for a precise reason: so the address becomes free again and you can sign up with the same one.",
        ],
      },
      {
        id: "partenaire",
        title: "6. If you are a partner",
        paragraphs: [
          "An account linked to a partner space cannot be deleted from the app. The app tells you so explicitly rather than deleting half of it.",
          "The reason is this: a partner space carries commitments to other people — bookings, tickets already issued, announced events. Unwinding them requires checking that no customer is left without an answer.",
          "Email support@yeyamo.com from your account address, with “Suppression de compte” as the subject. We work through it in order: your open bookings and tickets, closing your offers and events, then deleting the account. We tell you what remains at each step.",
          "Identity documents you provided to verify your partner space are kept for as long as that space exists. They are never public, only a YeYamo administrator can view them, and every view is recorded. They are deleted when your space closes; you can also ask for their deletion in the same message.",
        ],
      },
      {
        id: "questions",
        title: "7. A question about this page",
        paragraphs: [
          "Email support@yeyamo.com. Put “Suppression de compte” in the subject and, if you can, mention the address linked to your account: that lets us find your case.",
          "The privacy policy details the data categories, the purposes and your rights.",
        ],
      },
    ],
  },
};
