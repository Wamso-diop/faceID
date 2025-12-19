![Apercu du projet](img_projet/lontsie.png)

# 🎓 FaceAttend — Système Intelligent de Prise de Présence

FaceAttend est une application web intelligente de **prise de présence par reconnaissance faciale**, développée avec **Django** et **JavaScript**, permettant d’identifier automatiquement les étudiants et d’enregistrer leur présence de manière fiable.

Le projet vise à **automatiser**, **sécuriser** et **simplifier** la gestion des présences dans un cadre académique.

---

## 🚀 Fonctionnalités principales

- 📸 Reconnaissance faciale en temps réel via la caméra
- 👤 Identification automatique des étudiants
- 📋 Affichage dynamique des étudiants reconnus
- 🕒 Score de confiance pour chaque reconnaissance
- 💾 Enregistrement sécurisé des présences
- 🔁 Déduplication automatique (un étudiant = une seule présence)
- 🗓️ Gestion par cours et date
- 🛡️ Protection CSRF et validation côté serveur

---

## 🧠 Logique métier

- Aucune relation directe entre `Course` et `Student`
- Chargement **manuel** des étudiants depuis la base de données
- Reconnaissance faciale indépendante des inscriptions
- Sauvegarde basée uniquement sur les étudiants reconnus
- Identification unique par **ID backend**

---

## 🛠️ Technologies utilisées

### Backend
- Python 3
- Django
- Django ORM

### Frontend
- HTML5 / CSS3
- JavaScript (Vanilla)
- Bootstrap 5
- API Fetch
- WebRTC (caméra)

### Outils
- Git & GitHub
- Environnement virtuel Python (`venv`)

---

## 📂 Structure du projet

```text
faceattend/
├── attendance/
│   ├── views.py
│   ├── models.py
│   ├── urls.py
├── static/
│   └── js/
│       └── attendances.js
├── templates/
│   └── attendance.html
├── manage.py
├── requirements.txt
└── README.md


⚙️ Installation
1️⃣ Cloner le dépôt
git clone https://github.com/Wamso-diop/faceattend.git
cd faceattend

2️⃣ Créer et activer l’environnement virtuel
python -m venv venv
venv\Scripts\activate   # Windows
source venv/bin/activate # Linux / Mac

3️⃣ Installer les dépendances
pip install -r requirements.txt

4️⃣ Lancer le serveur
python manage.py runserver


Accès :

http://127.0.0.1:8000/

🔐 Sécurité et bonnes pratiques

Les environnements virtuels ne sont pas versionnés

Validation des données côté frontend et backend

Protection CSRF activée

Gestion des doublons par logique métier

📌 État du projet

✔ Fonctionnel

🔄 En cours d’amélioration

🧪 Projet expérimental / académique


👨‍💻 Auteur

BORIS LONTSIE
Étudiant en génie logiciel — Développeur web 

📄 Licence

Projet à usage éducatif et expérimental.
Toute réutilisation doit mentionner l’auteur.
