/* Bas de page : mentions légales (loi LCEN) et politique de confidentialité (RGPD), dans un volet repliable.
   Les éléments propres à l'association viennent du CMS (Accueil > Mentions légales) ; un champ vide fait
   simplement disparaître sa mention (jamais de crochets en ligne). L'e-mail vient du contact du BDS. */
import { $, escapeHtml, safeUrl } from './util.js?v=7162675b5a';
import { isEnglish } from './i18n.js?v=7162675b5a';

const HOST = 'GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107';
const HOST_PHONE = '+1\u00a0877\u00a0448\u00a04820'; // insécable : le numéro ne se coupe pas
const SHORT_NAME = 'BDS Kedge Marseille';

/** Valeurs du CMS, échappées. */
function readInfo(home) {
  const raw = (home && home.mentions_legales) || {};
  const v = (k) => escapeHtml(String(raw[k] || '').trim());
  const email = (home && home.contact && home.contact.email) || '';
  return {
    name: v('denomination'), rna: v('rna'), siret: v('siret'), address: v('adresse'), phone: v('telephone'),
    who: v('responsables'), role: v('qualite'), keep: v('conservation'), keepEn: v('conservation_en'),
    mail: email ? `<a href="mailto:${safeUrl(email)}">${escapeHtml(email)}</a>` : '',
  };
}

const join = (parts, sep) => parts.filter(Boolean).join(sep);

function textFr(i) {
  const publisher = i.name && i.name !== SHORT_NAME ? `l'association ${i.name}, dite « ${SHORT_NAME} »` :
    `l'association ${SHORT_NAME}`;
  const ids = join([i.rna && `déclarée en préfecture des Bouches-du-Rhône sous le numéro RNA ${i.rna}`, i.siret &&
    `SIRET ${i.siret}`], ', ');
  const keep = i.keep || "jusqu'à la fin de la saison sportive au titre de laquelle la licence a été demandée";
  return `<h4>Mentions légales</h4>
<p>Conformément aux articles 6-III et 19 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie \
numérique (LCEN), les informations suivantes sont portées à la connaissance des utilisateurs du site.</p>
<h5>Éditeur</h5>
<p>Le site est édité par ${publisher}, régie par la loi du 1er juillet 1901${ids ? ', ' + ids :
  ''}. ${join([i.address && `Siège social : ${i.address}.`, i.mail && `Courriel : ${i.mail}.`, i.phone &&
  `Téléphone : ${i.phone}.`], ' ')}</p>
${i.who ? `<h5>Direction de la publication</h5><p>Les directeurs de la publication sont ${i.who}${i.role ?
  `, en leur qualité de ${i.role} de l'association` : ''}.</p>` : ''}
<h5>Hébergement</h5>
<p>${HOST}, États-Unis, téléphone : ${HOST_PHONE}.</p>
<h5>Propriété intellectuelle</h5>
<p>La structure du site et l'ensemble de ses contenus (textes, photographies, visuels, logos, charte graphique) sont \
protégés par le Code de la propriété intellectuelle. Les marques et logos de KEDGE Business School, des \
partenaires et des projets de l'association demeurent la propriété de leurs titulaires respectifs. Toute \
reproduction, représentation ou réutilisation, totale ou partielle, sans autorisation écrite préalable est \
interdite (art. L. 122-4) et constitue une contrefaçon (art. L. 335-2 et suivants).</p>
<h5>Droit à l'image</h5>
<p>Les photographies représentant des personnes sont publiées avec leur accord, conformément à l'article 9 du Code \
civil. Toute personne peut demander le retrait d'une image la représentant${i.mail ? ` en écrivant à ${i.mail}` :
  ''} ; la demande est traitée dans les meilleurs délais.</p>
<h5>Responsabilité et liens externes</h5>
<p>L'association s'efforce de publier des informations exactes et à jour (dates, horaires, lieux, tarifs), sans \
pouvoir le garantir ; elles peuvent être modifiées à tout moment. Le site renvoie vers des sites tiers (Instagram, \
Lydia, FFSU, partenaires) sur lesquels l'association n'exerce aucun contrôle et dont elle décline \
toute responsabilité.</p>
<h5>Droit applicable</h5>
<p>Les présentes mentions légales sont régies par le droit français.</p>
<h4>Politique de confidentialité</h4>
<p>La présente politique informe les utilisateurs, conformément aux articles 13 et 14 du règlement (UE) 2016/679 \
(RGPD) et à la loi n° 78-17 du 6 janvier 1978 modifiée (« Informatique et Libertés »), des traitements de données \
personnelles liés au site.</p>
<h5>1. Responsable du traitement</h5>
<p>${publisher.replace(/^l'/, 'L’')}${i.role ? `, représentée par ses ${i.role}` : ''}${i.mail ?
  `. Contact : ${i.mail}` : ''}.</p>
<h5>2. Fonctionnement du formulaire de licence</h5>
<p>Le site ne collecte ni n'enregistre aucune donnée. Les informations saisies dans le formulaire restent sur \
l'appareil de l'utilisateur et servent uniquement à préparer un courriel, que l'utilisateur envoie lui-même, \
depuis sa propre messagerie, à l'association ; les pièces justificatives y sont jointes par ses soins. Le \
traitement par l'association commence à la réception de ce courriel.</p>
<h5>3. Données traitées</h5>
<ul><li>Identité : civilité, nom, prénom, date de naissance, nationalité (obligatoire).</li>\
<li>Coordonnées : adresse électronique, téléphone, code postal, commune, pays (obligatoire).</li>\
<li>Scolarité : statut, certificat de scolarité (obligatoire selon le statut).</li>\
<li>Pratique sportive : formule, sport principal, sport secondaire (obligatoire, sauf le sport secondaire).</li>\
<li>Santé : certificat médical, obligatoire pour la boxe uniquement ; situation de handicap, facultative.</li></ul>
<p>Les données obligatoires sont nécessaires à la délivrance de la licence ; à défaut, celle-ci \
ne peut être demandée.</p>
<h5>4. Finalités et bases légales</h5>
<ul><li>Gestion de l'adhésion, demande de licence auprès de la FFSU et échanges à ce sujet : exécution du contrat \
d'adhésion (art. 6.1.b RGPD).</li><li>Vérification du certificat médical (boxe) : obligation prévue par le Code du \
sport (art. L. 231-2 et suivants) et consentement explicite recueilli par case à cocher (art. 6.1.c et 9.2.a \
RGPD).</li><li>Prise en compte d'une situation de handicap déclarée : consentement explicite \
(art. 9.2.a RGPD).</li></ul>
<p>Aucune décision automatisée ni aucun profilage n'est mis en œuvre.</p>
<h5>5. Destinataires</h5>
<p>Les membres du bureau chargés des licences, dans la limite de leurs attributions ; la Fédération française du \
sport universitaire (FFSU), pour l'établissement de la licence, qui traite ensuite les données selon sa propre \
politique ; Lydia, pour le paiement, en qualité de responsable de traitement distinct. Le certificat médical n'est \
accessible qu'aux membres habilités du bureau et n'est transmis à aucun tiers, sauf exigence de la FFSU pour la \
délivrance de la licence. Aucune donnée n'est vendue ni cédée à des fins commerciales.</p>
<h5>6. Transferts hors de l'Union européenne</h5>
<p>Lors de la consultation du site, l'adresse IP et les données techniques de connexion sont transmises à GitHub, \
Inc. (hébergement), établi aux États-Unis. Ce transfert est encadré par la décision d'adéquation de la Commission \
européenne du 10 juillet 2023 relative au cadre de protection des données UE–États-Unis, auquel cette \
société est certifiée.</p>
<h5>7. Durée de conservation</h5>
<p>Les données sont conservées ${keep}, puis supprimées, courriels et pièces jointes compris. Le certificat médical \
n'est conservé que le temps nécessaire à la validation de l'inscription, et au plus tard \
jusqu'à la même échéance.</p>
<h5>8. Sécurité</h5>
<p>L'accès aux courriels de demande de licence et à leurs pièces jointes est réservé aux membres du bureau \
chargés des licences.</p>
<h5>9. Vos droits</h5>
<p>Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation et d'opposition, d'un droit à la \
portabilité de vos données, du droit de retirer votre consentement à tout moment (sans remettre en cause la \
licéité du traitement antérieur), ainsi que du droit de définir des directives relatives au sort de vos données \
après votre décès (art. 85 de la loi Informatique et Libertés). Ces droits s'exercent par courriel${i.mail ?
  ` à ${i.mail}` : ''} ; une réponse vous est apportée dans un délai d'un mois, prorogeable de deux mois si \
nécessaire (art. 12.3 RGPD), et une pièce d'identité peut être demandée en cas de doute raisonnable. Vous pouvez \
introduire une réclamation auprès de la CNIL, 3 place de Fontenoy, 75007 Paris, ou en ligne sur <a \
href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">cnil.fr/fr/plaintes</a>.</p>
<h5>10. Cookies et stockage local</h5>
<p>Le site ne dépose aucun cookie et n'utilise aucun outil de mesure d'audience ni de publicité. Il enregistre \
uniquement, dans le stockage local du navigateur, la langue choisie par l'utilisateur ; ce stockage, strictement \
nécessaire au service demandé, est dispensé de consentement (art. 82 de la loi Informatique et Libertés).</p>
<h5>11. Mise à jour</h5>
<p>La présente politique peut être modifiée à tout moment ; la version en vigueur est celle publiée sur le site. \
Dernière mise à jour : 30 novembre 2026.</p>`;
}

function textEn(info) {
  const i = { ...info, who: info.who.replace(/ et /g, ' and '), role: info.role.replace(/^coprésidents$/i,
    'co-presidents').replace(/^président$/i, 'president') };
  const publisher = i.name && i.name !== SHORT_NAME ? `${i.name}, known as “${SHORT_NAME}”` : SHORT_NAME;
  const ids = join([i.rna && `registered with the Bouches-du-Rhône prefecture under RNA number ${i.rna}`, i.siret &&
    `SIRET ${i.siret}`], ', ');
  const keep = i.keepEn || (i.keep ? `for the period stated in the French version (${i.keep})` :
    'until the end of the sports season for which the licence was requested');
  return `<h4>Legal notice</h4>
<p>In accordance with articles 6-III and 19 of French law no. 2004-575 of 21 June 2004 on confidence in the digital \
economy (LCEN), users of this site are informed of the following.</p>
<h5>Publisher</h5>
<p>This site is published by ${publisher}, a not-for-profit association governed by the French law of 1 July \
1901${ids ? ', ' + ids : ''}. ${join([i.address && `Registered office: ${i.address}.`, i.mail &&
  `E-mail: ${i.mail}.`, i.phone && `Phone: ${i.phone}.`], ' ')}</p>
${i.who ? `<h5>Publication directors</h5><p>The publication directors are ${i.who}${i.role ?
  `, as ${i.role} of the association` : ''}.</p>` : ''}
<h5>Hosting</h5>
<p>${HOST}, United States, phone: ${HOST_PHONE}.</p>
<h5>Intellectual property</h5>
<p>The structure of the site and all of its content (texts, photographs, visuals, logos, design) are protected by the \
French Intellectual Property Code. The trademarks and logos of KEDGE Business School, of the partners and of the \
association's projects remain the property of their respective owners. Any reproduction, representation or reuse, \
in whole or in part, without prior written permission is prohibited (art. L. 122-4) and constitutes infringement \
(art. L. 335-2 et seq.).</p>
<h5>Image rights</h5>
<p>Photographs showing people are published with their consent, in accordance with article 9 of the French Civil \
Code. Anyone may ask for a picture of them to be removed${i.mail ? ` by writing to ${i.mail}` :
  ''}; requests are handled as quickly as possible.</p>
<h5>Liability and external links</h5>
<p>The association strives to publish accurate and up-to-date information (dates, times, places, prices) but cannot \
guarantee it; it may change at any time. The site links to third-party sites (Instagram, Lydia, FFSU, partners) \
over which the association has no control and for which it accepts no liability.</p>
<h5>Governing law</h5>
<p>This legal notice is governed by French law.</p>
<h4>Privacy policy</h4>
<p>In accordance with articles 13 and 14 of Regulation (EU) 2016/679 (GDPR) and the amended French law no. 78-17 of 6 \
January 1978 (“Informatique et Libertés”), this policy informs users about the processing of personal \
data related to the site.</p>
<h5>1. Data controller</h5>
<p>${publisher}${i.role ? `, represented by its ${i.role}` : ''}${i.mail ? `. Contact: ${i.mail}` : ''}.</p>
<h5>2. How the licence form works</h5>
<p>The site neither collects nor stores any data. The information entered in the form stays on the user's device and \
is only used to prepare an e-mail, which users send to the association themselves, from their own mailbox; \
supporting documents are attached by them. Processing by the association starts when this e-mail is received.</p>
<h5>3. Data processed</h5>
<ul><li>Identity: title, surname, first name, date of birth, nationality (required).</li>\
<li>Contact details: e-mail address, phone, postcode, town, country (required).</li>\
<li>Studies: status, certificate of enrolment (required depending on status).</li>\
<li>Sport: plan, main sport, second sport (required, except the second sport).</li>\
<li>Health: medical certificate, required for boxing only; disability, optional.</li></ul>
<p>Required data is needed to issue the licence; without it, the licence cannot be requested.</p>
<h5>4. Purposes and legal bases</h5>
<ul><li>Managing membership, requesting the licence from the FFSU and related exchanges: performance of the \
membership contract (art. 6.1.b GDPR).</li><li>Checking the medical certificate (boxing): obligation under the \
French Sports Code (art. L. 231-2 et seq.) and explicit consent given by ticking a box (art. 6.1.c and 9.2.a \
GDPR).</li><li>Taking a declared disability into account: explicit consent (art. 9.2.a GDPR).</li></ul>
<p>No automated decision-making or profiling takes place.</p>
<h5>5. Recipients</h5>
<p>Board members in charge of licences, within the limits of their duties; the French university sports federation \
(FFSU), to issue the licence, which then processes the data under its own policy; Lydia, for payment, as a \
separate controller. The medical certificate is only accessible to authorised board members and is not passed on \
to any third party, unless the FFSU requires it to issue the licence. No data is sold or transferred \
for commercial purposes.</p>
<h5>6. Transfers outside the European Union</h5>
<p>When the site is visited, the IP address and technical connection data are sent to GitHub, Inc. (hosting), based \
in the United States. This transfer is covered by the European Commission's adequacy decision of 10 July 2023 on \
the EU–US Data Privacy Framework, under which the company is certified.</p>
<h5>7. Retention period</h5>
<p>Data is kept ${keep}, then deleted, including e-mails and attachments. The medical certificate is only kept for as \
long as needed to validate the registration, and at the latest until the same date.</p>
<h5>8. Security</h5>
<p>Access to licence request e-mails and their attachments is restricted to board members in charge of licences.</p>
<h5>9. Your rights</h5>
<p>You have the right to access, rectify, erase, restrict and object to the processing of your data, the right to \
data portability, the right to withdraw your consent at any time (without affecting the lawfulness of prior \
processing), and the right to set instructions for what happens to your data after your death (art. 85 of the \
French data protection law). These rights can be exercised by e-mail${i.mail ? ` to ${i.mail}` :
  ''}; you will receive a reply within one month, which may be extended by two months if necessary (art. 12.3 GDPR), \
and proof of identity may be requested in case of reasonable doubt. You can lodge a complaint with the CNIL, 3 \
place de Fontenoy, 75007 Paris, France, or online at <a href="https://www.cnil.fr/fr/plaintes" target="_blank" \
rel="noopener">cnil.fr/fr/plaintes</a>.</p>
<h5>10. Cookies and local storage</h5>
<p>The site sets no cookies and uses no audience measurement or advertising tools. It only stores, in the browser's \
local storage, the language chosen by the user; this storage, strictly necessary for the requested service, is \
exempt from consent (art. 82 of the French data protection law).</p>
<h5>11. Updates</h5>
<p>This policy may be changed at any time; the version in force is the one published on the site. Last \
updated: 30 November 2026.</p>`;
}

/** Dessine le volet du bas de page (en gardant son état ouvert/fermé au changement de langue). */
export function renderLegal(home) {
  const box = $('legal');
  if (!box) return;
  const info = readInfo(home);
  const open = !!box.querySelector('details[open]');
  const en = isEnglish();
  box.innerHTML = `<details class="legal"${open ? ' open' : ''}><summary>${en ? 'Legal notice and privacy policy' :
    'Mentions légales et politique de confidentialité'}</summary><div class="lgin">${en ? textEn(info) :
    textFr(info)}</div></details>`;
}
