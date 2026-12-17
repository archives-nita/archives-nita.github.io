# Contrôles avant publication – Archives NITA

Ce dossier n'est **pas** publié sur le site : il sert uniquement à GitHub.

À chaque dépôt sur la branche principale, GitHub lance `controles.js` :

1. fichiers présents et complets (index.html, css/app.css, les 9 fichiers de js/ dont js/outils.js chargé à la demande, sw.js, manifest.json) ;
2. code JavaScript sans erreur de syntaxe, aucun nom déclaré dans deux fichiers ;
3. protection du navigateur (CSP) stricte et empreintes SRI des fichiers css/ et js/ à jour
   (après toute modification d'un fichier css/ ou js/ : `node tests/csp.js index.html`) ;
4. essais dans un vrai navigateur avec des données fictives : interface ordinateur et téléphone (36 contrôles),
   rôle Observateur en lecture seule (10 contrôles), page découpée et cache (v493.js), essai d'injection (securite.js), Observateur et recherches (v494.js), écritures groupées et entrées gelées (v496.js), lecteur PDF pdf.js 6 (v497.js), emplacements et versements ligne par ligne (v498.js), polices intégrées, demandes de reproduction et registre PDF (v499.js), connexion de secours si jsDelivr est bloqué (v500.js), message clair si le navigateur est trop ancien et supabase-js 2.120.1 (v501.js), GED : dépôt parallèle, résumé avant l’envoi, lots de 500 et reprise, affichage 360 à 1 440 px, outils d’administration chargés à la demande (v502.js), GED chiffrée avec la clé NITA : en-têtes de clé sur les envois et lectures, gros fichiers lus en flux (v503.js), historique d’un document ouvert depuis Récents, Favoris ou la recherche (v503b.js), vérification d’intégrité affichée une seule fois (v503c.js), issue de chaque téléchargement au journal (v505.js), PDF ouvert tout de suite avec progression et premières pages pendant le chargement (v506.js, utilise pdfjs-dist installé pour les essais), GED rapide : lien gardé 4 minutes et actions affichées sans attendre la relecture (v507.js), lecteur PDF préparé dès l'affichage de la GED et moteur partagé (v508.js), glissement entre dossiers, « Annuler » après la corbeille et panneau tiré vers le bas sur téléphone (v509.js), erreurs inattendues notées pour le bulletin technique et bulletin affiché dans Santé du système (v510.js), QR code d’authenticité des documents imprimés, écran « Vérifier un document », numérisation au téléphone dans la GED et liste d’un emplacement ouverte à l’écran (v511.js, utilise pdf-lib et qrcode-generator installés pour les essais), GED chargée à la demande, lecture des PDF fiable (page bloquée sautée, pause pendant un dépôt, reprise automatique sur ordinateur) et supabase-js 2.120.1 (v535.js), lecture des scans quand l’application est en arrière-plan (v536.js).

Tout est vert → l'application est publiée. Un seul échec → **rien n'est publié**, la version en ligne reste inchangée.
Résultat visible dans l'onglet **Actions** du dépôt.

Lancer les contrôles sur un ordinateur : `cd tests && npm install && npx playwright install chromium && node controles.js`
