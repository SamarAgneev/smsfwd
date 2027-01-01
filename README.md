# Smart SMS Forwarder download site

The site is static and has no third-party runtime dependencies. It displays the Main and Utility Key APKs from `releases.json`; the Main app update checker consumes the separate Main-only `update.json`.

## Existing public site

The download page is served from `https://smsfwd.qorix.dpdns.org/` using GitHub Pages. Its configured source is the public repository `SamarAgneev/smsfwd`, cloned under `website\site-only`. The GitHub Pages custom domain is stored in `website\CNAME` and copied into each release bundle.

DNS for `smsfwd.qorix.dpdns.org` is managed by DigitalPlat and uses a CNAME record pointing to `SamarAgneev.github.io`. Release generation uses `https://smsfwd.qorix.dpdns.org` as its base URL so APK and feed links use the custom domain. The publisher validates and pushes the signed bundle to the `main` branch; GitHub Pages serves the custom domain over HTTPS after certificate provisioning.

The previous Pages URL aliases `https://samaragneev.github.io/smsfwd-hub/` and `https://samaragneev.github.io/smart-sms-forwarder-site/` were removed so only the canonical `smsfwd` repository remains. GitHub Pages does not automatically redirect project-site URLs when a repository is renamed. DU-1.3.6 migrates either saved URL after installation; existing DU-1.3.5 and earlier installs must download DU-1.3.6 manually from the current site once. Production-signed installs can update in place.

## Public app and service links

- Smart SMS Forwarder and Utility Key downloads: <https://smsfwd.qorix.dpdns.org/>
- App update feed: <https://smsfwd.qorix.dpdns.org/update.json>
- NexaCrate photo gallery: <https://nexacrate.qorix.dpdns.org/>
- NexaCrate support center: <https://nexacrate.qorix.dpdns.org/support.html>
- NexaCrate shared-account and Worker setup: [cloudflare-nexacrate README](../cloudflare-nexacrate/README.md)

Manual photo uploads are available in **Settings → Automatic photo uploads → Choose a photo to upload**. Automatic library sync can be enabled or disabled in the same Settings section. The Android application source is maintained in the project workspace; the GitHub Pages repository contains the public download site and release files only.

## Create a local preview

Run `.\website\Build-LocalPreview.ps1` to build both debug APKs and copy both download cards, APKs, and icons into `website\local-preview`. To serve that folder on the same PC, run:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory .\website\local-preview
```

Then open `http://127.0.0.1:8765`. This is a local debug preview only. The Main app requires HTTPS for its update feed, so this localhost page does not configure or test in-app update delivery.

## Prepare a signed release bundle

Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\website\New-LocalReleaseKeystore.ps1` once to create a private production keystore outside the project. It generates a strong random password and stores a DPAPI-encrypted copy for this Windows user under `%LOCALAPPDATA%\SmartSmsForwarderRelease`. Use `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\website\Export-LocalReleasePassword.ps1` in a local PowerShell window to save a recovery copy in your password manager. Back up the keystore and its password; losing either can make future app updates impossible. Use the **same signing keystore** for every Main and Utility Key release.

Increment `versionCode` and update `versionName` in both module Gradle files for each release. Then run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\website\Build-ReleaseSite.ps1 -BaseUrl 'https://smsfwd.qorix.dpdns.org' -Notes 'Release notes here'
```

The bypass applies only to this PowerShell process and does not change the machine execution policy. If signing values are not already set in the process, the script prompts for the keystore path and alias and reads both passwords without echoing them. It temporarily passes those values to Gradle, then clears the prompted environment values.

The script runs the unit tests, builds the signed Main APK and Utility Key (which embeds the matching Main APK), and stages a website bundle under `website\dist`. The website lists both signed APKs. It creates:

- `index.html`, `styles.css`, and `app.js` for the one-page download site
- `releases.json` for the Main and Utility Key download cards
- `update.json` in the exact format expected by the Main app's update checker
- The version-named Main and Utility Key APKs in `downloads`

The build script does not upload files. For this configured GitHub Pages site, publish the signed bundle with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\website\Release-And-Publish.ps1
```

The release script securely prompts for any missing keystore details, builds/tests both signed APKs, and stages `website\dist`. The publisher validates both APKs, the HTTPS download URLs, shared release signing certificate, CNAME, and clean Pages worktree before committing the website, both app icons, update feed, and both APKs to `main`. The Key card is a direct download; `update.json` remains Main-only so the Main app updater never offers Utility Key as a Main app update. Then verify `https://smsfwd.qorix.dpdns.org/update.json` and both download cards. Android still requires the user to confirm APK installation.

To build and inspect a signed bundle without publishing, add `-BuildOnly` to `Release-And-Publish.ps1`. The first production-signed installation replaces the prior debug-signed app; uninstalling the debug version may remove its local settings/history, so record anything needed first.

## Important release limitations

- The GitHub Pages site/repository is configured. Releases are published when you run the combined script; this is not an automatic build on every source change.
- Utility Key signs in with the same Firebase email/password account as Smart SMS Forwarder. It does not save the raw password; its session tokens are encrypted using Android Keystore and are removed on sign-out.
- No production keystore or signing secret is stored in this project.
- The previous APKs are debug-signed. A production signing key will not update them in place; migrate/reinstall existing debug installations before receiving production-signed updates. Uninstalling can erase local app data; export or record anything important first.
- Website and feed versions update when the release script is run and the resulting bundle is uploaded. Automatic remote deployment requires separately configuring a trusted host and release pipeline.
