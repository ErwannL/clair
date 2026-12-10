/**
 * Variantes FICTIVES de courriers (2 par catégorie) pour tester la robustesse de l'analyse :
 * formulations différentes, majuscules, formats de date et de montant variés, dates relatives,
 * date du courrier en tête, en pied ou absente. Aucune de ces données ne correspond à une personne réelle.
 * Elles ne sont PAS proposées comme exemples dans l'interface (voir `FIXTURES`).
 */
import type { Fixture } from './index'

export interface Variante extends Omit<Fixture, 'dateLimiteIso'> {
  /** Date limite attendue, ou null quand elle ne peut pas être déterminée honnêtement. */
  dateLimiteIso: string | null
  /** Vrai si l'analyse doit conseiller de vérifier la date de réception. */
  verifierReception: boolean
}

export const VARIANTES: Variante[] = [
  {
    id: 'caf-majuscules',
    categorie: 'caf',
    titre: 'CAF : tout en majuscules, « au plus tard le », sans date de courrier',
    dateLimiteIso: '2027-03-03',
    montant: 90,
    verifierReception: false,
    personal: ['Camille Exemple', '0000000'],
    texte: `CAISSE D'ALLOCATIONS FAMILIALES - SERVICE DES PRESTATIONS

CAMILLE EXEMPLE
NUMERO ALLOCATAIRE : 0000000

VOTRE DOSSIER FAIT L'OBJET D'UN CONTROLE.
NOUS AVONS CONSTATE UN TROP-PERCU D'ALLOCATION LOGEMENT.
SOMME A REMBOURSER : 90 euros.

MERCI DE REPONDRE AU PLUS TARD LE 3 MARS 2027 SUR CAF.FR.
SANS REPONSE, VOS DROITS POURRONT ETRE SUSPENDUS.`,
  },
  {
    id: 'caf-relatif-pied',
    categorie: 'caf',
    titre: 'CAF : délai relatif, date du courrier en pied, montant « 1.234,56 EUR »',
    dateLimiteIso: '2027-03-03',
    montant: 1234.56,
    verifierReception: false,
    personal: ['Camille Exemple', '0000000'],
    texte: `Caf de Exempleville
Madame, Monsieur,

Après vérification de vos ressources, la Caf a constaté un indu de prime d'activité d'un montant de 1.234,56 EUR.
Vous devez régler cette dette ou nous contacter sous 30 jours à compter de la date du présent courrier.
Votre numéro d'allocataire : 0000000, titulaire Camille Exemple.

Nous restons à votre disposition sur caf.fr.

Fait à Exempleville, le 1er février 2027`,
  },
  {
    id: 'impots-point',
    categorie: 'impots',
    titre: 'Impôts : date « 03.03.2027 », montant « 1.234,56 EUR »',
    dateLimiteIso: '2027-03-03',
    montant: 1234.56,
    verifierReception: false,
    personal: ['Camille Exemple', '00 00 000 000 000'],
    texte: `Direction générale des Finances publiques
Avis d'impôt sur le revenu 2026

Contribuable : Camille Exemple, numéro fiscal 00 00 000 000 000

Montant à payer : 1.234,56 EUR
Le paiement doit intervenir avant le 03.03.2027 sur impots.gouv.fr.
En cas de retard, une majoration de 10 % sera appliquée.`,
  },
  {
    id: 'impots-entete-minuscules',
    categorie: 'impots',
    titre: 'Impôts : en minuscules, date du courrier en en-tête, « date limite de paiement »',
    dateLimiteIso: '2027-02-15',
    montant: 412,
    verifierReception: false,
    personal: ['Camille Exemple'],
    texte: `service des impôts des particuliers de exempleville
Le 4 janvier 2027

madame camille exemple,

votre taxe foncière 2026 reste en partie impayée.
solde à régler : 412 euros.
date limite de paiement : 15 février 2027.
pour toute difficulté, contactez le centre des finances publiques ou votre espace impots.gouv.fr.`,
  },
  {
    id: 'urssaf-relatif-entete',
    categorie: 'urssaf',
    titre: 'URSSAF : délai de 15 jours, date du courrier en en-tête',
    dateLimiteIso: '2027-01-25',
    montant: 2345,
    verifierReception: false,
    personal: ['Camille Exemple', 'Lot n° 0000'],
    texte: `URSSAF Exemple-Région
Le 10 janvier 2027

Camille Exemple, micro-entrepreneur

Objet : cotisations sociales impayées

Vos cotisations du dernier trimestre n'ont pas été réglées. Le montant dû s'élève à 2 345,00 €.
Merci de régler cette somme dans un délai de 15 jours.
À défaut, une procédure de recouvrement pourra être engagée.`,
  },
  {
    id: 'urssaf-sans-date',
    categorie: 'urssaf',
    titre: 'URSSAF : délai relatif depuis la réception, aucune date de courrier',
    dateLimiteIso: null,
    montant: 412.5,
    verifierReception: true,
    personal: ['Camille Exemple'],
    texte: `URSSAF - mise en demeure

Madame Camille Exemple,

Nous vous mettons en demeure de payer 412,50 euros de cotisations dans un délai de 15 jours à compter de la réception de ce courrier.
Passé ce délai, des majorations de retard seront appliquées.`,
  },
  {
    id: 'assurance-sinistre',
    categorie: 'assurance',
    titre: 'Assurance : sinistre, « avant le 1er février 2027 », franchise en euros',
    dateLimiteIso: '2027-02-01',
    montant: 150,
    verifierReception: false,
    personal: ['Camille Exemple', '0000'],
    texte: `Assurances Exemple Habitation
Dossier sinistre n° 0000

Camille Exemple,

Suite à votre déclaration de dégât des eaux, nous avons besoin de deux devis de réparation.
Merci de nous les transmettre avant le 1er février 2027.
Une franchise de 150 euros restera à votre charge selon votre contrat.`,
  },
  {
    id: 'assurance-jusquau',
    categorie: 'assurance',
    titre: 'Assurance : prime impayée, « jusqu\'au 28 février 2027 », montant « 315,40 EUR »',
    dateLimiteIso: '2027-02-28',
    montant: 315.4,
    verifierReception: false,
    personal: ['Camille Exemple', '0000'],
    texte: `MUTUELLE EXEMPLE - ASSURANCE AUTOMOBILE

Contrat n° 0000
Madame Camille Exemple

Votre prime annuelle de 315,40 EUR n'a pas été prélevée. Vos garanties sont maintenues jusqu'au 28 février 2027.
Passé cette date, votre contrat pourrait être résilié.`,
  },
  {
    id: 'bail-au-plus-tard',
    categorie: 'bail',
    titre: 'Bail : régularisation de loyer « au plus tard le 5 mars 2027 »',
    dateLimiteIso: '2027-03-05',
    montant: 850,
    verifierReception: false,
    personal: ['Camille Exemple'],
    texte: `Agence Exemple Immobilier

À l'attention de Camille Exemple, locataire

Votre loyer de février n'a pas été reçu. Le montant dû est de 850 euros.
Merci de le régler au plus tard le 5 mars 2027 par virement.
Le propriétaire se réserve le droit de poursuivre selon les clauses du bail.`,
  },
  {
    id: 'bail-apres-date',
    categorie: 'bail',
    titre: 'Bail : préavis et dépôt de garantie, « le 10 février 2027 au plus tard »',
    dateLimiteIso: '2027-02-10',
    montant: 1100,
    verifierReception: false,
    personal: ['Camille Exemple'],
    texte: `Votre propriétaire, via son bailleur gestionnaire
Camille Exemple,

Nous avons bien reçu votre préavis de départ. L'état des lieux de sortie doit avoir lieu le 10 février 2027 au plus tard.
Le dépôt de garantie de 1 100,00 € sera restitué après l'état des lieux, sous réserve de la quittance de loyer finale.`,
  },
  {
    id: 'amende-relatif-pied',
    categorie: 'amende',
    titre: 'Amende : délai de 45 jours, date du courrier en pied, montant « 135 EUR »',
    dateLimiteIso: '2027-02-26',
    montant: 135,
    verifierReception: false,
    personal: ['Camille Exemple', 'AA-000-AA'],
    texte: `ANTAI
Avis de contravention - stationnement

Titulaire : Camille Exemple, véhicule AA-000-AA

Vous devez payer l'amende forfaitaire de 135 EUR dans un délai de 45 jours à compter de la date d'envoi du présent avis.
Vous pouvez la contester sur amendes.gouv.fr.

Fait à Exempleville, le 12 janvier 2027`,
  },
  {
    id: 'amende-majuscules',
    categorie: 'amende',
    titre: 'AMENDE : majuscules, « AVANT LE 03.03.2027 »',
    dateLimiteIso: '2027-03-03',
    montant: 68,
    verifierReception: false,
    personal: ['Camille Exemple', 'AA-000-AA'],
    texte: `AVIS DE CONTRAVENTION
EXCES DE VITESSE - AMENDE FORFAITAIRE DE 68 euros

CAMILLE EXEMPLE - VEHICULE AA-000-AA

PAIEMENT A EFFECTUER AVANT LE 03.03.2027 SUR AMENDES.GOUV.FR.`,
  },
]
