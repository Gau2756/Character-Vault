from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"]


def ability_modifier(score):
    return (int(score) - 10) // 2


def proficiency_bonus(level):
    return 2 + (int(level) - 1) // 4


def signed_number(value):
    return f"{value:+d}"


def safe_text(value):
    if value is None or value == "":
        return "-"

    return escape(str(value)).replace("\n", "<br/>")

def create_styles():
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="CharacterTitle",
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        alignment=TA_CENTER,
        spaceAfter=6,
    ))

    styles.add(ParagraphStyle(
        name="CharacterSubtitle",
        fontName="Helvetica",
        fontSize=11,
        leading=14,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#555555"),
        spaceAfter=16,
    ))

    styles.add(ParagraphStyle(
        name="SectionTitle",
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        spaceBefore=14,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="FieldLabel",
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#555555"),
        alignment=TA_CENTER,
    ))

    styles.add(ParagraphStyle(
        name="FieldValue",
        fontName="Helvetica",
        fontSize=12,
        leading=15,
        alignment=TA_CENTER,
    ))

    styles.add(ParagraphStyle(
        name="AbilityScore",
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        alignment=TA_CENTER,
    ))

    styles.add(ParagraphStyle(
        name="CharacterBody",
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        spaceAfter=5,
        splitLongWords=True,
    ))

    return styles

def create_table(rows, widths):
    table = Table(rows, colWidths=widths, hAlign="CENTER")

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1),
         colors.HexColor("#F7F7F7")),

        ("GRID", (0, 0), (-1, -1),
         0.5, colors.HexColor("#BBBBBB")),

        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),

        ("ALIGN", (0, 0), (-1, -1), "CENTER"),

        ("TOPPADDING", (0, 0), (-1, -1), 8),

        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))

    return table


def create_field(label, value, styles):
    return [
        Paragraph(safe_text(label), styles["FieldLabel"]),
        Spacer(1, 4),
        Paragraph(safe_text(value), styles["FieldValue"]),
    ]

def create_character_info(character, styles, width):
    rows = [
        [
            create_field("Race",
                         character.get("race"), styles),

            create_field("Class",
                         character.get("characterClass"), styles),

            create_field("Subclass",
                         character.get("subclass"), styles),
        ],
        [
            create_field("Background",
                         character.get("background"), styles),

            create_field("Alignment",
                         character.get("alignment"), styles),

            create_field("Level",
                         character.get("level", 1), styles),
        ],
    ]

    return create_table(rows, [width / 3] * 3)

def create_ability_scores(character, styles, width):
    stats = character.get("stats", {})
    row = []

    for ability in ABILITIES:
        score = int(stats.get(ability, 10))
        modifier = ability_modifier(score)

        cell = [
            Paragraph(ability, styles["FieldLabel"]),

            Spacer(1, 4),

            Paragraph(str(score), styles["AbilityScore"]),

            Spacer(1, 4),

            Paragraph(
                signed_number(modifier),
                styles["FieldValue"],
            ),
        ]

        row.append(cell)

    return create_table([row], [width / 6] * 6)

def create_combat_stats(character, styles, width):
    level = int(character.get("level", 1))

    stats = character.get("stats", {})
    dexterity = int(stats.get("DEX", 10))

    hp = character.get("hp", 1)
    max_hp = character.get("maxHp", hp)

    rows = [
        [
            create_field("Armor Class",
                         character.get("armorClass", 10), styles),

            create_field("Base Initiative",
                         signed_number(ability_modifier(dexterity)),
                         styles),

            create_field("Speed",
                         f"{character.get('speed', 30)} ft.", styles),

            create_field("Proficiency",
                         signed_number(proficiency_bonus(level)),
                         styles),
        ],
        [
            create_field("Current HP", hp, styles),

            create_field("Maximum HP", max_hp, styles),

            create_field("Temporary HP",
                         character.get("temporaryHp", 0), styles),

            create_field("Level", level, styles),
        ],
    ]

    return create_table(rows, [width / 4] * 4)

def add_list_section(story, title, items, styles):
    story.append(
        Paragraph(title, styles["SectionTitle"])
    )

    if not items:
        story.append(
            Paragraph("None recorded.", styles["CharacterBody"])
        )
        return

    for item in items:
        story.append(
            Paragraph(
                safe_text(item),
                styles["CharacterBody"],
                bulletText="\u2022",
            )
        )


def add_notes_section(story, notes, styles):
    story.append(
        Paragraph("Notes", styles["SectionTitle"])
    )

    story.append(
        Paragraph(
            safe_text(notes) if notes else "No notes recorded.",
            styles["CharacterBody"],
        )
    )

def draw_footer(canvas, doc):
    canvas.saveState()

    page_width, _ = letter

    canvas.setStrokeColor(colors.HexColor("#BBBBBB"))

    canvas.line(
        36, 40,
        page_width - 36, 40,
    )

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#777777"))

    canvas.drawString(
        36, 27,
        "Character Vault",
    )

    canvas.drawRightString(
        page_width - 36, 27,
        f"Page {doc.page}",
    )

    canvas.restoreState()

def generate_pdf(character: dict) -> bytes:
    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=54,
        title=str(character.get("name") or "Character Sheet"),
        author="Character Vault",
    )

    styles = create_styles()
    story = []

    # Character name
    story.append(
        Paragraph(
            safe_text(character.get("name") or "Unnamed Character"),
            styles["CharacterTitle"],
        )
    )

    # Game system
    story.append(
        Paragraph(
            safe_text(character.get("system", "D&D 5e (2014)")),
            styles["CharacterSubtitle"],
        )
    )

    # General character information
    story.append(
        create_character_info(character, styles, document.width)
    )

    # Ability scores
    story.append(
        Paragraph("Ability Scores", styles["SectionTitle"])
    )

    story.append(
        create_ability_scores(character, styles, document.width)
    )

    # Combat statistics
    story.append(
        Paragraph("Combat Statistics", styles["SectionTitle"])
    )

    story.append(
        create_combat_stats(character, styles, document.width)
    )

    # Inventory
    add_list_section(
        story,
        "Inventory",
        character.get("inventory", []),
        styles,
    )

    # Abilities
    add_list_section(
        story,
        "Abilities",
        character.get("abilities", []),
        styles,
    )

    # Notes
    add_notes_section(
        story,
        character.get("notes", ""),
        styles,
    )

    document.build(
        story,
        onFirstPage=draw_footer,
        onLaterPages=draw_footer,
    )

    pdf_bytes = buffer.getvalue()
    buffer.close()

    return pdf_bytes