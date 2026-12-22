"""Describe our tables to Directus, in French: python -m app.cms_setup

Safe to run again: it updates labels and form layout, and never deletes anything.
Directus "schema apply" is not used because it refuses tables it did not create itself.
"""

import json
import os
import time
import urllib.error
import urllib.request

QUESTION_TYPES = [
    {"text": "Une seule bonne réponse", "value": "single_choice"},
    {"text": "Plusieurs bonnes réponses", "value": "multiple_choice"},
    {"text": "Remettre dans l'ordre", "value": "ordering"},
    {"text": "Tu préfères… (vote, sans bonne réponse)", "value": "would_you_rather"},
]
HIDDEN = {"hidden": True, "readonly": True}


def label(text: str) -> dict:
    return {"translations": [{"language": "fr-FR", "translation": text}]}


COLLECTIONS = {
    "playlists": {"icon": "queue_music", "display_template": "{{title}}", **label("Playlists")},
    "questions": {"icon": "quiz", "display_template": "{{prompt}}", **label("Questions")},
    # Edited from the question and playlist forms.
    "answer_options": {
        "hidden": True,
        "display_template": "{{label}}",
        "sort_field": "position",
        **label("Réponses"),
    },
    "playlist_questions": {
        "hidden": True,
        "display_template": "{{question_id.prompt}}",
        "sort_field": "position",
        **label("Questions de playlist"),
    },
}

# Listed in display order.
FIELDS = {
    "playlists": {
        "id": HIDDEN,
        "title": {"interface": "input", "required": True, **label("Titre")},
        "description": {"interface": "input-multiline", **label("Description")},
        "is_timed": {
            "interface": "boolean",
            "special": ["cast-boolean"],
            "note": "Sinon, c'est l'hôte qui révèle chaque réponse.",
            **label("Avec timer"),
        },
        "timer_seconds": {
            "interface": "input",
            "options": {"min": 5, "max": 600},
            "hidden": True,
            "conditions": [
                {
                    "name": "Timer on",
                    "rule": {"_and": [{"is_timed": {"_eq": True}}]},
                    "hidden": False,
                }
            ],
            "note": "En secondes, entre 5 et 600.",
            **label("Durée par question"),
        },
        "entries": {
            "interface": "list-m2m",
            "special": ["m2m"],
            "options": {
                "layout": "table",
                "fields": ["question_id.prompt", "question_id.question_type"],
            },
            **label("Questions"),
        },
        "created_at": HIDDEN,
    },
    "questions": {
        "id": HIDDEN,
        "prompt": {"interface": "input-multiline", "required": True, **label("Question")},
        "question_type": {
            "interface": "select-dropdown",
            "options": {"choices": QUESTION_TYPES},
            "display": "labels",
            "display_options": {"choices": QUESTION_TYPES},
            "required": True,
            **label("Type"),
        },
        "media_file_id": {
            "interface": "file",
            "special": ["file"],
            "display": "file",
            "note": "Facultatif.",
            **label("Image ou son"),
        },
        "options": {
            "interface": "list-o2m",
            "special": ["o2m"],
            "options": {
                "layout": "table",
                "fields": ["label", "is_correct", "detail"],
                "enableSelect": False,
            },
            "note": "4 réponses maximum pour un choix. Pour « Remettre dans l'ordre », range-les ici dans le bon ordre : "
            "elles sont mélangées pendant la partie.",
            **label("Réponses"),
        },
        "created_at": HIDDEN,
    },
    "answer_options": {
        "id": HIDDEN,
        "question_id": {"hidden": True},
        "label": {"interface": "input", "required": True, **label("Réponse")},
        "is_correct": {
            "interface": "boolean",
            "special": ["cast-boolean"],
            "display": "boolean",
            "note": "Ignoré pour « Remettre dans l'ordre » et « Tu préfères ».",
            **label("Bonne réponse"),
        },
        "detail": {
            "interface": "input",
            "note": "Affichée à la révélation, par exemple une date ou un nombre de ventes.",
            **label("Précision"),
        },
        "position": {"hidden": True},
    },
    "playlist_questions": {
        "id": HIDDEN,
        "playlist_id": {"hidden": True},
        "question_id": {
            "interface": "select-dropdown-m2o",
            "special": ["m2o"],
            "options": {"template": "{{prompt}}"},
            **label("Question"),
        },
        "position": {"hidden": True},
    },
}

RELATIONS = {
    ("answer_options", "question_id"): {
        "one_field": "options",
        "sort_field": "position",
        "one_deselect_action": "delete",
    },
    ("playlist_questions", "playlist_id"): {
        "one_field": "entries",
        "junction_field": "question_id",
        "sort_field": "position",
        "one_deselect_action": "delete",
    },
    ("playlist_questions", "question_id"): {"junction_field": "playlist_id"},
}


class Directus:
    def __init__(self, url: str, email: str, password: str) -> None:
        self._url = url
        self._headers = {"Content-Type": "application/json"}
        session = self.call("POST", "/auth/login", {"email": email, "password": password})
        self._headers["Authorization"] = f"Bearer {session['access_token']}"

    def call(self, method: str, path: str, body: dict | None = None) -> dict | list | None:
        data = None if body is None else json.dumps(body).encode()
        request = urllib.request.Request(self._url + path, data, self._headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                content = response.read()
                return json.loads(content).get("data") if content else None
        except urllib.error.HTTPError as error:
            raise SystemExit(f"{method} {path}: {error.code} {error.read().decode()}") from error


def wait_until_ready(url: str) -> None:
    """The first start takes a while: Directus creates its own tables."""
    for _ in range(60):
        try:
            urllib.request.urlopen(f"{url}/server/ping", timeout=5).close()
            return
        except OSError:
            time.sleep(2)
    raise SystemExit("Directus does not answer. See: docker compose logs cms")


def configure(cms: Directus) -> None:
    # Directus remembers the columns it has seen: make it notice those of the last migration.
    cms.call("POST", "/utils/cache/clear?system")

    for sort, (collection, meta) in enumerate(COLLECTIONS.items(), start=1):
        cms.call("PATCH", f"/collections/{collection}", {"meta": {"sort": sort, **meta}})

    for collection, fields in FIELDS.items():
        existing = {field["field"] for field in cms.call("GET", f"/fields/{collection}")}
        for sort, (name, meta) in enumerate(fields.items(), start=1):
            body = {"meta": {"sort": sort, "width": "full", **meta}}
            if name in existing:
                cms.call("PATCH", f"/fields/{collection}/{name}", body)
            elif meta["interface"].startswith("list-"):
                # Virtual field, for the "many" side of a relation.
                body |= {"field": name, "type": "alias"}
                cms.call("POST", f"/fields/{collection}", body)
            else:
                raise SystemExit(f"Column {collection}.{name} is missing: run the migrations.")

    for (collection, field), meta in RELATIONS.items():
        cms.call("PATCH", f"/relations/{collection}/{field}", {"meta": meta})

    known = {(r["collection"], r["field"]) for r in cms.call("GET", "/relations")}
    if ("questions", "media_file_id") not in known:
        cms.call(
            "POST",
            "/relations",
            {
                "collection": "questions",
                "field": "media_file_id",
                "related_collection": "directus_files",
                "schema": {"on_delete": "SET NULL"},
                "meta": {},
            },
        )
    cms.call("PATCH", "/settings", {"project_name": "quizz", "default_language": "fr-FR"})


if __name__ == "__main__":
    wait_until_ready(os.environ["CMS_URL"])
    configure(
        Directus(
            os.environ["CMS_URL"],
            os.environ["DIRECTUS_ADMIN_EMAIL"],
            os.environ["DIRECTUS_ADMIN_PASSWORD"],
        )
    )
    print("Directus is ready.")
