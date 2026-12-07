# Shell Setup Notes — Windows Environment

**Data:** 2026-12-07
**Cel:** Udokumentowanie problemów z powłoką cmd.exe podczas deploy/devops i rekomendacje.

---

## Problemy

| Komenda | Problem | Przyczyna |
|---------|---------|-----------|
| `ssh` | 'ssh' is not recognized | Brak OpenSSH w PATH lub niezainstalowany |
| `curl` | 'curl' is not recognized | Brak curl w systemie |
| `powershell` | 'powershell' is not recognized | PowerShell nie w PATH (możliwe że `pwsh` zamiast `powershell`) |
| `where` | 'where' is not recognized | `where` istnieje w cmd.exe, ale nie w PATH |

## Działające narzędzia

| Komenda | Status |
|---------|--------|
| `node` | ✅ v25.6.0 |
| `npm` | ✅ dostępny |
| `git` | ✅ dostępny |

## Zainstalowane pakiety npm (globalne)

- `httpie@1.1.2` — CLI HTTP client (alternative to curl)
- `http-server@14.1.1` — prosty serwer HTTP

## Rekomendacje

### Opcja A: Zainstalować Git Bash (rekomendowane)
Git Bash zawiera: `ssh`, `curl`, `bash`, `grep`, `sed`, `awk` i inne UNIX-owe narzędzia.
```bash
# Pobierz z: https://git-scm.com/download/win
# Po instalacji używaj Git Bash zamiast cmd.exe
```

### Opcja B: Zainstalować Windows OpenSSH
```powershell
# Windows 10/11 ma OpenSSH optional feature:
Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0
```

### Opcja C: Używać Node.js do testów HTTP
Zamiast curl, można używać Node.js:
```bash
node -e "const h=require('https');h.get('https://guitar-app.amadler.pl/api/health',r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>console.log(r.statusCode,d))})"
```

Lub zainstalowanego `httpie`:
```bash
# httpie wymaga aby być w PATH — może trzeba dodać %APPDATA%\npm do PATH
npx httpie GET https://guitar-app.amadler.pl/api/health