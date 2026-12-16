# Deploy Wardly

## GitHub

Create an empty public repository named wardly at https://github.com/new. Leave README, license and gitignore unchecked. In the extracted wardly folder open a terminal and run the following, replacing YOUR_ACCOUNT with your GitHub username.

```sh
git init
git add .
git status --short
```

Check that dist, src and docs are included and no database, virtual environment, credentials or personal files are listed. Then run

```sh
git commit -m "Build responsive patient admission register"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/wardly.git
git push -u origin main
```

## PythonAnywhere

Follow https://help.pythonanywhere.com/pages/Flask/ for manual configuration. In a Bash console on the host run

```sh
git clone https://github.com/YOUR_ACCOUNT/wardly.git ~/wardly
cd ~/wardly
python3.12 -m venv ~/.venvs/wardly
source ~/.venvs/wardly/bin/activate
python -m pip install -r requirements.txt
python -m flask --app app demo
echo "$HOME/.venvs/wardly"
```

In Web, add a web app with Manual configuration and the matching Python version. If 3.12 is unavailable, use 3.11 in both places. Set Virtualenv to the absolute path printed above. Replace the generated WSGI file contents with

```python
import sys
from pathlib import Path
sys.path.insert(0, str(Path.home() / "wardly"))
from app import app as application
```

Save and reload. Flask serves assets from dist, so leave static file mappings empty. Use the actual public HTTPS address shown on the Web page.

## Before submission

1. Open the public URL in a private window. Add a fictional record, filter, edit and discharge it. Reload the web app from the host and verify that the record persists. Delete the test record.
2. Edit README.md on GitHub. Replace Pending deployment with the clickable public URL and commit. Verify screenshots and both URLs while signed out.
3. Use the employer's submission instructions. Never publish credentials or real patient details.
