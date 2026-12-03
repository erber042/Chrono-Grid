# CHRONO // GRID auf GitHub Pages hosten

Diese App ist als reine statische Web-Anwendung mit Firebase (Authentication + Cloud Firestore) aufgebaut und benötigt **keinen eigenen Server**.

## Einrichtung in 2 Schritten

1. **Repository auf GitHub hochladen & GitHub Pages aktivieren**
   - Code auf den Branch `main` pushen.
   - Im GitHub-Repository öffnen: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   - Der enthaltene Workflow `.github/workflows/deploy-pages.yml` baut die App automatisch und veröffentlicht sie unter `https://<ihr-name>.github.io/<repo-name>/`.

2. **GitHub-Pages-Domain in Firebase freigeben (einmalig für den Login)**
   - In der [Firebase Console](https://console.firebase.google.com/) das Projekt `formidable-shade-fdrm3` öffnen.
   - Navigieren zu **Authentication → Settings → Authorized domains**.
   - Auf **Add domain** klicken und Ihre GitHub-Pages-Domain eintragen (z. B. `ihr-name.github.io`).

Danach können sich beliebig viele Personen über die GitHub-Pages-URL anmelden, bleiben auf ihrem Gerät eingeloggt und ihre Wochenzeiten werden automatisch in Firestore gespeichert.
