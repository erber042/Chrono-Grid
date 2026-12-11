# CHRONO // GRID – Einfach auf GitHub Pages hochladen (ohne Build)

Die komplette Online-App (inkl. Anmeldung, „Gerät merken“ und automatischer Cloud-Speicherung für mehrere Personen) liegt fertig gebaut als **eine einzige `index.html`-Datei** vor. Sie brauchen **kein Node.js, kein `npm` und keine GitHub Actions**.

## Variante A (Am einfachsten): Nur 1 Datei hochladen

1. **Fertige `index.html` holen**
   - Klicken Sie direkt in der App oben auf **GitHub-Upload** → **Fertige index.html herunterladen** (oder nehmen Sie die fertige Datei `docs/index.html` aus diesem Projekt).
2. **Auf GitHub hochladen & Pages einschalten**
   - Öffnen Sie Ihr Repository auf GitHub → **Add file → Upload files** → ziehen Sie nur diese eine **`index.html`** hinein → **Commit changes**.
   - Gehen Sie auf **Settings → Pages → Build and deployment**.
   - Wählen Sie bei *Source*: **Deploy from a branch**, dann **Branch: `main`** und Ordner **`/ (root)`** → **Save**.
   - Nach ca. 1 Minute ist Ihre App unter `https://<ihr-name>.github.io/<repo-name>/` live.
3. **Einmalig Ihre GitHub-Domain in Firebase freigeben (für den Online-Login)**
   - Öffnen Sie: https://console.firebase.google.com/project/formidable-shade-fdrm3/authentication/settings
   - Klicken Sie bei **Authorized domains** auf **Add domain** und tragen Sie Ihre Domain ein (z. B. `ihr-name.github.io`).
   - *Tipp:* Wenn Sie Schritt 3 vergessen, zeigt der Login-Bildschirm automatisch die genaue Domain mit Kopier-Knopf und Direkt-Link an.
4. **Einmalig E-Mail/Passwort-Login für iPhone (ohne Google) einschalten**
   - Öffnen Sie: https://console.firebase.google.com/project/formidable-shade-fdrm3/authentication/providers
   - Klicken Sie auf **Add new provider → Email/Password → Enable → Save**.
   - Danach können Sie sich am iPhone direkt per E-Mail & Passwort registrieren/anmelden – oder im Profil Ihres Google-Kontos unter **Passwort** ein Passwort für dasselbe Konto festlegen.

## Variante B: Ganzes Projekt auf GitHub hochladen

Wenn Sie alle Projektdateien auf GitHub hochladen, wählen Sie unter **Settings → Pages → Deploy from a branch** einfach:
- **Branch: `main`** und Ordner **`/docs`** → **Save**.

Auch hier ist kein Build nötig, weil `docs/index.html` bereits fertig gebaut im Repository liegt.
