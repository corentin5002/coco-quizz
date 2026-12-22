"""Add a small demo playlist: python -m app.seed"""

from sqlalchemy import select

from app.database import SessionLocal
from app.models import AnswerOption, Playlist, PlaylistQuestion, Question, QuestionType

DEMO_TITLE = "Démo"


def build_demo() -> Playlist:
    questions = [
        Question(
            prompt="Quelle est la capitale de l'Australie ?",
            question_type=QuestionType.SINGLE_CHOICE,
            options=[
                AnswerOption(label="Sydney", position=1),
                AnswerOption(label="Canberra", position=2, is_correct=True),
                AnswerOption(label="Melbourne", position=3),
                AnswerOption(label="Perth", position=4),
            ],
        ),
        Question(
            prompt="Lesquels de ces animaux sont des mammifères ?",
            question_type=QuestionType.MULTIPLE_CHOICE,
            options=[
                AnswerOption(label="Dauphin", position=1, is_correct=True),
                AnswerOption(label="Requin", position=2),
                AnswerOption(label="Chauve-souris", position=3, is_correct=True),
                AnswerOption(label="Manchot", position=4),
            ],
        ),
        Question(
            prompt="Classe ces événements du plus ancien au plus récent.",
            question_type=QuestionType.ORDERING,
            options=[
                AnswerOption(label="Prise de la Bastille", position=1, detail="1789"),
                AnswerOption(label="Inauguration de la tour Eiffel", position=2, detail="1889"),
                AnswerOption(label="Premiers pas sur la Lune", position=3, detail="1969"),
                AnswerOption(label="Chute du mur de Berlin", position=4, detail="1989"),
            ],
        ),
    ]
    return Playlist(
        title=DEMO_TITLE,
        description="Une question de chaque type",
        entries=[
            PlaylistQuestion(question=question, position=position)
            for position, question in enumerate(questions, start=1)
        ],
    )


def main() -> None:
    with SessionLocal() as session:
        if session.scalar(select(Playlist).where(Playlist.title == DEMO_TITLE)):
            print("Demo playlist already there, nothing to do.")
            return
        session.add(build_demo())
        session.commit()
        print("Demo playlist added.")


if __name__ == "__main__":
    main()
