# Laptop setup: Node.js and Python

*For the owner, on Windows 11. About 15 minutes. Checked 2026-12-20.*

You'll do three things, once each:

| Part | What | Needed before |
|---|---|---|
| 1 | Let PowerShell run the small scripts that developer tools use | Part 2 |
| 2 | Install Node.js, which builds, runs and tests the website | Phase 0 |
| 3 | Create a Python environment for the one-time spreadsheet import | Phase 1 |

**Terms used here**

- **Terminal / PowerShell:** the window where you type commands. Open it from Start → type `Terminal` → Enter. Each command below goes on one line: paste it, press Enter, and wait for the prompt (`PS C:\...>`) to come back before the next one.
- **Repo folder:** your copy of foodDataViz, where the `README.md` file is.
- **Virtual environment (`.venv`):** a private folder of Python packages for this project only, so it can't clash with anything else on the laptop. It's git-ignored, so it never goes to GitHub.

---

## Part 1: Let PowerShell run local scripts

**Why:** out of the box, Windows blocks every PowerShell script. `npm` (Node's package tool) and the Python environment's "activate" step are both small scripts, so without this they fail with *"running scripts is disabled on this system"*.

**What the setting does:** `RemoteSigned` lets scripts made or installed on this laptop run, and still blocks scripts downloaded from the internet unless their publisher signed them. It applies to your Windows account only. It's Microsoft's own default on Windows Server and the usual developer setting.

1. Run:

   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```

   If it asks to confirm, type `Y` and press Enter.

2. Check it:

   ```powershell
   Get-ExecutionPolicy
   ```

   Expected: `RemoteSigned`.

**To undo later:** `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy Undefined`.

---

## Part 2: Install Node.js

**Why:** Node.js runs JavaScript outside the browser. The project uses it to build the site, run the tests (`npm run regression`) and talk to Supabase and Cloudflare. We use the **LTS** ("long-term support") version, the one kept stable and patched for about three years. On 2026-12-20 that's version 26.

1. Install it with Windows' built-in installer tool, `winget`:

   ```powershell
   winget install --id OpenJS.NodeJS.LTS --exact
   ```

   Windows asks "Do you want to allow this app to make changes?". Click **Yes**. Wait for "Successfully installed".

2. **Close the terminal window and open a new one.** The new window picks up the newly installed commands.

3. Check it:

   ```powershell
   node --version
   ```

   Expected: `v26.` followed by more numbers.

   ```powershell
   npm --version
   ```

   Expected: a version number. If you see "running scripts is disabled", do Part 1, then try again.

That's all for Node. The Supabase and Cloudflare tools, the test tools and everything else come later through `npm`, inside the project, when an agent runs `npm ci`. You don't install them by hand.

**Updating later** (the orchestrator will say when):

```powershell
winget upgrade --id OpenJS.NodeJS.LTS --exact
```

---

## Part 3: Create the Python environment

**Why:** the one-time spreadsheet import (Phase 1) is a Python program. Its packages live in a `.venv` folder inside the repo folder, created with Python's built-in `venv` tool, so there's nothing extra to install.

**Why not pyenv?** pyenv switches between several Python versions. This project needs exactly one, Python 3.13, and Windows' `py` launcher can already pick it. If you'd rather use pyenv-win anyway, that works too: what matters is Python 3.13 and a `.venv` folder in the repo folder.

1. **Check which Pythons you have:**

   ```powershell
   py --list
   ```

   Expected: a line with `3.13` (`-V:3.13`). There may be others, such as `3.13-32` (32-bit) or `2.7`. That's fine, because the next steps ask for 3.13 by name.

   If there's no 3.13, install it and then open a new terminal:

   ```powershell
   winget install --id Python.Python.3.13 --exact
   ```

2. **Go to the repo folder** (change the path if your copy lives elsewhere):

   ```powershell
   cd "$HOME\Documents\gitRepos\foodDataViz\foodDataViz"
   ```

3. **Create the environment:**

   ```powershell
   py -3.13 -m venv .venv
   ```

   This takes a few seconds and creates a `.venv` folder.

4. **Turn it on ("activate"):**

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   Your prompt now starts with `(.venv)`. **Do this in every new terminal** before running Python commands for this project. Agents do it for themselves.

5. **Check it's the right Python:**

   ```powershell
   python -c "import sys, struct; print(sys.version.split()[0], struct.calcsize('P') * 8, 'bit', sys.prefix)"
   ```

   Expected: `3.13.` followed by more numbers, `64 bit`, and a path ending in `.venv`. If it says `32 bit`, delete the `.venv` folder and repeat step 3 with `py -V:3.13 -m venv .venv`.

6. **Install the packages.** The package list, `scripts/import_excel/requirements.txt`, is created in Phase 1, Task 1, and the orchestrator will tell you when it exists. Then, with `(.venv)` showing, run:

   ```powershell
   python -m pip install --upgrade pip
   ```

   ```powershell
   python -m pip install -r scripts/import_excel/requirements.txt
   ```

   Expected: "Successfully installed …" listing pandas, openpyxl, rapidfuzz, httpx, python-dotenv, pytest, ruff and their helpers.

7. **Check the tools:**

   ```powershell
   python -m pytest --version
   ```

   ```powershell
   ruff --version
   ```

   Both print a version number.

**To turn the environment off:** `deactivate`. **To start over:** close the terminal, delete the `.venv` folder, and repeat from step 3.

---

## Checking everything together

Once Phase 0 has created the project (after its first two pull requests), this one command runs every test on the laptop, with no internet and no AI. It's the same command the agents and GitHub use:

```powershell
npm ci
```

```powershell
npm run regression
```

Expected: a short list of `PASS` lines. After Phase 1 it includes an `import` line, which needs Part 3.

## If something goes wrong

| You see | Fix |
|---|---|
| `running scripts is disabled on this system` | Do Part 1, then open a new terminal |
| `'node' is not recognized` or `'npm' is not recognized` | Close every terminal and open a new one. If it persists, restart the laptop |
| `winget` asks to accept source agreements | Type `Y`. It's the Microsoft Store catalog's terms for listing packages |
| `py` is not recognized | The Python launcher isn't installed. Run the `winget install --id Python.Python.3.13` command in Part 3 step 1 |
| The prompt doesn't show `(.venv)` | Run Part 3 step 4 again from the repo folder |
| `FAIL import … .venv missing` in the regression output | Do Part 3 |
