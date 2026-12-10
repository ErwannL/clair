import type { Categorie } from './types'

/** Informations générales et prudentes par catégorie. Rien ici n'est un conseil juridique. */
export interface CategoryKnowledge {
  label: string
  expediteur: string
  resume: string
  demande: string
  consequences: string
  etapes: string[]
  /** Mots-clés (sans accents, minuscules) avec leur poids. */
  keywords: Array<[RegExp, number]>
}

export const KNOWLEDGE: Record<Exclude<Categorie, 'autre'>, CategoryKnowledge> = {
  caf: {
    label: 'CAF',
    expediteur: 'Caisse d’allocations familiales (CAF)',
    resume: 'Ce courrier semble venir de la CAF. Il concerne vos aides ou allocations.',
    demande: 'La CAF semble vous demander de vérifier votre situation ou de lui transmettre des informations ou des pièces.',
    consequences:
      'Si les pièces demandées ne sont pas envoyées à temps, vos droits pourraient être suspendus ou réduits. Une somme déjà versée pourrait aussi vous être réclamée.',
    etapes: [
      'Relisez le courrier et repérez les pièces ou informations demandées.',
      'Connectez-vous à votre espace personnel sur caf.fr pour vérifier votre dossier.',
      'Envoyez les pièces demandées avant la date indiquée, si possible depuis votre espace en ligne.',
      'Conservez une copie de ce que vous envoyez.',
      'En cas de désaccord, il serait possible de demander des explications ou de contester auprès de la CAF.',
    ],
    keywords: [
      [/\bcaf\b/, 3],
      [/caisse d'allocations familiales/, 3],
      [/allocations? familiales?/, 2],
      [/\bcaf\.fr\b/, 2],
      [/\b(apl|rsa|aah)\b/, 1],
      [/prime d'activite/, 2],
      [/quotient familial/, 1],
      [/\bindu\b|trop[- ]percu/, 1],
      [/\ballocations?\b/, 1],
    ],
  },
  impots: {
    label: 'Impôts',
    expediteur: 'Direction générale des Finances publiques (DGFiP, service des impôts)',
    resume: 'Ce courrier semble venir de l’administration fiscale. Il concerne vos impôts.',
    demande: 'L’administration fiscale semble vous demander de payer une somme, de vérifier un avis ou de fournir des informations.',
    consequences:
      'Un impôt non payé à temps pourrait entraîner une majoration, en général de 10 %, et des pénalités ou des poursuites.',
    etapes: [
      'Relisez l’avis et repérez le montant et la date limite.',
      'Vérifiez les informations sur impots.gouv.fr, dans votre espace particulier.',
      'Payez en ligne ou par le moyen indiqué avant la date limite.',
      'En cas de difficulté, il serait possible de demander un délai de paiement à votre service des impôts.',
      'En cas d’erreur, il serait possible de présenter une réclamation dans les délais indiqués sur l’avis.',
    ],
    keywords: [
      [/\bdgfip\b/, 3],
      [/impots\.gouv/, 3],
      [/direction generale des finances publiques/, 3],
      [/avis d'impot|avis d'imposition/, 3],
      [/service des impots|centre des finances publiques/, 2],
      [/impot sur le revenu|taxe fonciere|taxe d'habitation/, 2],
      [/numero fiscal|revenu fiscal/, 1],
      [/\bimpots?\b/, 1],
    ],
  },
  urssaf: {
    label: 'URSSAF',
    expediteur: 'URSSAF (cotisations sociales)',
    resume: 'Ce courrier semble venir de l’URSSAF. Il concerne des cotisations sociales.',
    demande: 'L’URSSAF semble vous demander de payer des cotisations ou de faire une déclaration.',
    consequences:
      'Des cotisations impayées ou une déclaration manquante pourraient entraîner des majorations de retard et, ensuite, une procédure de recouvrement.',
    etapes: [
      'Relisez le courrier et repérez les montants et les périodes concernés.',
      'Connectez-vous à votre espace sur urssaf.fr pour vérifier vos comptes.',
      'Payez ou déclarez avant la date limite.',
      'En cas de difficulté, il serait possible de demander un délai de paiement à l’URSSAF.',
      'En cas de désaccord, il serait possible de contester auprès de l’URSSAF dans les délais indiqués.',
    ],
    keywords: [
      [/\burssaf\b/, 4],
      [/cotisations? sociales?/, 2],
      [/micro-?entrepreneur|auto-?entrepreneur/, 1],
      [/\bcotisations?\b/, 1],
      [/\bsiret\b/, 1],
    ],
  },
  assurance: {
    label: 'Assurance',
    expediteur: 'Votre assureur',
    resume: 'Ce courrier semble venir d’un assureur. Il concerne un contrat d’assurance ou un sinistre.',
    demande: 'Votre assureur semble vous demander de répondre ou de fournir des pièces concernant votre contrat ou un sinistre.',
    consequences:
      'Sans réponse, le dossier pourrait être bloqué ou refusé. Une prime impayée pourrait entraîner la suspension de vos garanties, puis la résiliation du contrat.',
    etapes: [
      'Relisez le courrier et repérez le numéro de contrat ou de dossier.',
      'Rassemblez les pièces demandées, par exemple devis, factures ou photos.',
      'Répondez à votre assureur avant la date indiquée, de préférence par lettre recommandée ou espace client.',
      'Conservez une copie de tout ce que vous envoyez.',
      'Pour une résiliation, vérifiez les délais prévus dans votre contrat.',
    ],
    keywords: [
      [/\bassurance\b|\bassureur\b/, 2],
      [/sinistre/, 3],
      [/resiliation/, 1],
      [/\bmutuelle\b/, 1],
      [/\bfranchise\b/, 1],
      [/\bgaranties?\b/, 1],
      [/contrat n|police n/, 1],
      [/\bprime\b/, 1],
    ],
  },
  bail: {
    label: 'Bail',
    expediteur: 'Votre propriétaire ou son agence',
    resume: 'Ce courrier semble concerner votre logement loué (bail, loyer ou préavis).',
    demande: 'Votre propriétaire ou son agence semble vous demander de payer, de répondre ou de respecter une échéance du bail.',
    consequences:
      'Un loyer impayé ou un délai non respecté pourrait entraîner des pénalités et, à terme, une procédure. Les règles précises dépendent de votre bail.',
    etapes: [
      'Relisez le courrier et votre contrat de bail.',
      'Vérifiez vos paiements et quittances de loyer.',
      'Répondez par écrit, de préférence par lettre recommandée, et gardez une preuve.',
      'En cas de difficulté, contactez rapidement votre propriétaire pour trouver une solution.',
      'Une association de locataires ou l’ADIL de votre département pourrait vous renseigner gratuitement.',
    ],
    keywords: [
      [/\bbail\b/, 3],
      [/\bloyer\b/, 2],
      [/\bproprietaire\b|\bbailleur\b/, 2],
      [/\bpreavis\b/, 2],
      [/depot de garantie/, 3],
      [/\blocataire\b/, 1],
      [/\bquittance\b/, 1],
    ],
  },
  amende: {
    label: 'Amende',
    expediteur: 'ANTAI (Agence nationale de traitement automatisé des infractions)',
    resume: 'Ce courrier semble être un avis de contravention (une amende).',
    demande: 'On semble vous demander de payer une amende ou de désigner le conducteur, ou de contester dans un délai précis.',
    consequences:
      'Une amende non payée sous 45 jours pourrait être majorée. Passé le délai, elle pourrait être recouvrée par le Trésor public.',
    etapes: [
      'Relisez l’avis et repérez le montant, la date de l’infraction et le délai.',
      'Vérifiez les informations sur amendes.gouv.fr.',
      'Payez dans le délai indiqué, ou contestez si vous pensez qu’il y a une erreur.',
      'La contestation passe en général par la procédure indiquée sur l’avis, dans le délai prévu.',
      'Conservez la preuve de votre paiement ou de votre contestation.',
    ],
    keywords: [
      [/\bantai\b/, 4],
      [/avis de contravention/, 3],
      [/amende forfaitaire/, 3],
      [/\bamendes?\b/, 2],
      [/\bcontravention\b|\binfraction\b/, 1],
      [/amendes\.gouv/, 3],
    ],
  },
}

export const AUTRE = {
  expediteur: 'Expéditeur non identifié',
  resume:
    'Nous n’avons pas réussi à reconnaître le type de ce courrier. Nous préférons ne pas deviner.',
  demande: 'Nous ne pouvons pas dire avec certitude ce qui vous est demandé. Relisez le courrier avec attention.',
  consequences:
    'Nous ne pouvons pas dire ce qui pourrait se passer. Par prudence, ne laissez pas ce courrier sans réponse si une date limite y figure.',
  etapes: [
    'Relisez le courrier en entier et repérez qui écrit et ce qui est demandé.',
    'Contactez l’organisme qui vous a écrit, avec les références du courrier, pour vérifier ce qu’il attend de vous.',
    'Si besoin, un conseiller France Services ou un point-justice peut vous aider gratuitement.',
    'Conservez le courrier et une trace de vos échanges.',
  ],
}
