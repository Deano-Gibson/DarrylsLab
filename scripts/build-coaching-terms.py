"""Update the original terms' first page; retain Darryl's remaining pages exactly."""
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
import re
import shutil
from xml.sax.saxutils import escape
import fitz
from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
ORIGINAL = ROOT / "server/documents/dl-coaching-terms-2026-11-27.pdf"
OUTPUT = ROOT / "server/documents/dl-coaching-terms-2026-12-06-original-style.pdf"

class TermsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_article = False
        self.tag = None
        self.text = []
        self.sections = {}
        self.section = None

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            self.in_article = True
        if self.in_article and tag in ("h2", "p", "li"):
            self.tag, self.text = tag, []

    def handle_data(self, data):
        if self.in_article and self.tag:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            text = " ".join("".join(self.text).split())
            if tag == "h2":
                self.section = text
                self.sections[text] = []
            elif self.section:
                self.sections[self.section].append((tag, text))
            self.tag = None
        if tag == "article":
            self.in_article = False

def pdf_text(text):
    return escape(text.replace("—", "-").replace("’", "'"))

def build():
    parser = TermsParser()
    parser.feed((ROOT / "terms.html").read_text(encoding="utf-8"))
    prices = parser.sections["Personal training prices"]
    items = [text for tag, text in prices if tag == "li"]
    rows = [["Package", "Sessions", "Price"], ["Free first session", "1", "FREE"]]
    for item in items[1:5]:
        name, description = item.split(": ", 1)
        amount = re.search(r"£\d+", description).group()
        count = re.search(r"\d+ sessions", description)
        rows.append([name, count.group().split()[0] if count else "1", amount])
    monthly = re.fullmatch(r"Monthly offer: (£\d+) per month, including (.*)\.", items[5])
    assert monthly, "Expected the current monthly offer"
    rows.append(["Monthly offer", "2/week", monthly[1]])
    assert [row[2] for row in rows[1:]] == ["FREE", "£30", "£110", "£210", "£290", "£229"]
    assert rows[5][1] == "12"

    rl_config.invariant = 1
    body = ParagraphStyle("Body", fontName="Times-Roman", fontSize=12, leading=14, spaceAfter=10)
    heading = ParagraphStyle("Heading", parent=body, fontName="Times-Bold", fontSize=14, leading=17, spaceBefore=2, spaceAfter=14, keepWithNext=True)
    bullet = ParagraphStyle("Bullet", parent=body, leftIndent=36, bulletIndent=11, spaceAfter=0)
    brand = ParagraphStyle("Brand", parent=body, fontName="Times-Bold", fontSize=24, leading=28, spaceAfter=16)
    subtitle = ParagraphStyle("Subtitle", parent=body, fontName="Times-Bold", fontSize=18, leading=21, spaceAfter=14)
    story = [
        Paragraph("DL COACHING", brand),
        Paragraph("Personal Training – Terms &amp; Conditions", subtitle),
        Paragraph("Welcome to DL Coaching! These terms are here to make sure both the coach and client understand how sessions, packages and bookings work. By purchasing a session or package, you agree to the following terms.", body),
        Paragraph("1. Personal training prices", heading),
        Paragraph("The current in-person personal training prices are:", body),
    ]
    table = Table(rows, colWidths=[147, 50, 37], rowHeights=20, hAlign="LEFT", spaceAfter=14)
    table.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "Times-Roman", 12),
        ("FONTNAME", (0, 0), (-1, 0), "Times-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D0D0D0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F4F4F4"), colors.white]),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("LEFTPADDING", (0, 0), (-1, -1), 2.35),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2.35),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(table)
    free_session = next(text for tag, text in prices if tag == "p")
    story.append(Paragraph(pdf_text(free_session), body))
    story.append(Paragraph(pdf_text(f"The monthly offer is {monthly[1]} per month and includes {monthly[2]}. Promotional offers cannot be combined with other discounts unless agreed in advance."), body))
    story.append(Paragraph("2. Session validity and expiry", heading))
    for tag, text in parser.sections["Session validity and expiry"]:
        if tag == "li":
            label, detail = text.split(":", 1)
            story.append(Paragraph(f"<b>{pdf_text(label)}:</b>{pdf_text(detail)}", bullet, bulletText="•"))
        else:
            story.append(Paragraph(pdf_text(text), body))

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=50.6929, rightMargin=50.6929, topMargin=50.6929, bottomMargin=50.6929)
    doc.build(story)
    first = fitz.open(stream=buffer.getvalue(), filetype="pdf")
    assert len(first) == 1, "Updated first page must retain the original pagination"
    original = fitz.open(ORIGINAL)
    result = fitz.open()
    result.insert_pdf(first)
    result.insert_pdf(original, from_page=1)
    result.set_metadata({"title": "DL Coaching - Personal Training Terms & Conditions", "author": "DL Coaching", "subject": "Updated to match the 3 December 2026 price list; original document format"})
    result.save(OUTPUT, garbage=4, deflate=True, no_new_id=True)
    for index in range(1, len(original)):
        assert result[index].get_pixmap().samples == original[index].get_pixmap().samples
    shutil.copyfile(OUTPUT, ROOT / "output/pdf" / OUTPUT.name)
    print(OUTPUT)

if __name__ == "__main__":
    build()

