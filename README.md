# SKINZ LAB

Storefront responsive pour SKINZ LAB, marque de skins décoratifs et protecteurs pour ordinateurs portables.

## Stack

- HTML, CSS et JavaScript vanilla pour le storefront.
- Vercel Functions (Node.js) pour la réception des demandes.
- Vercel Blob privé pour stocker les images clients et les dossiers de commande.
- Déploiement Git connecté à Vercel.

## Parcours client

1. Le client choisit un design de la collection ou sélectionne une création personnalisée.
2. Il renseigne la marque et la référence exacte de son ordinateur.
3. Il joint des photos de la machine (capot, dessous/étiquette, clavier et côtés).
4. Il peut indiquer les dimensions qu'il connaît, les zones, la finition et ses coordonnées.
5. Les images sont téléversées dans un espace Blob privé, puis la demande est enregistrée.
6. L'équipe consulte les demandes dans `/admin.html`.

Les images sont privées et ne sont pas publiées sur le site. Chaque fichier est limité à 4 Mo, avec JPG, PNG et WEBP acceptés. La demande exige au moins une photo de l'ordinateur. Une demande personnalisée exige également une image de design.

## Administration

- URL : `/admin.html`
- Authentification par le secret Vercel `SKINZ_ADMIN_TOKEN`.
- Les fichiers privés sont servis par `/api/file` après authentification.
- Ne jamais publier ou partager le secret administrateur.

## Variables Vercel

- `BLOB_READ_WRITE_TOKEN` : créé lors de la configuration du stockage privé.
- `SKINZ_ADMIN_TOKEN` : secret d'accès au tableau de bord.

## Compatibilité et mesures

Une photographie seule ne permet pas de déduire une dimension physique exacte. La marque et la référence précise du PC restent nécessaires pour vérifier les dimensions constructeur, les découpes, les charnières, les ports et les zones à préserver. Les dimensions saisies par le client sont facultatives et doivent être vérifiées avant confirmation.

## Paiement et engagement

Aucun paiement en ligne n'est activé. Le formulaire enregistre une demande d'étude, pas une commande confirmée. Le prix, la disponibilité, la faisabilité, le délai et le lieu de remise sont validés avec le client avant tout engagement.

## Galerie

Les galeries utilisent des visuels SVG locaux SKINZ LAB. Elles ne dépendent plus de liens d'images tiers susceptibles de disparaître.
