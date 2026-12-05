"""Build the matching customer PDF from the website terms. Requires reportlab."""

from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak


ROOT = Path(__file__).resolve().parents[1]
VERSION = "coaching-2026-12-06"
OUTPUT = ROOT / "server/documents/dl-coaching-terms-2026-12-06.pdf"


class TermsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_article = False
        self.tag = None
        self.text = []
        self.blocks = []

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
            if text and text != "Back to my enquiry":
                self.blocks.append((tag, text))
            self.tag = None
        if tag == "article":
            self.in_article = False


def pdf_text(text):
    return escape(text.translate(str.maketrans({"—": "-", "–": "-", "’": "'", "‘": "'", "“": '"', "”": '"'})))


def build():
    parser = TermsParser()
    parser.feed((ROOT / "terms.html").read_text(encoding="utf-8"))
    assert VERSION in parser.blocks[0][1], "Website and PDF versions must match"
    text = " ".join(value for _, value in parser.blocks)
    for expected in ("£30", "£110", "£210", "£290", "£229", "12 sessions", "45 minutes"):
        assert expected in text, f"Missing current offer: {expected}"
    for retired in ("£90", "£200", "£360", "16 sessions", "60-minute"):
        assert retired not in text, f"Retired offer remains: {retired}"

    rl_config.invariant = 1
    ink = colors.HexColor("#112337")
    blue = colors.HexColor("#0877B9")
    body = ParagraphStyle("Body", fontName="Helvetica", fontSize=10.5, leading=14, textColor=ink, spaceAfter=7)
    heading = ParagraphStyle("Heading", parent=body, fontName="Helvetica-Bold", fontSize=13, leading=17, textColor=blue, spaceBefore=10, spaceAfter=6, keepWithNext=True)
    bullet = ParagraphStyle("Bullet", parent=body, leftIndent=13, firstLineIndent=-10, spaceAfter=5)
    title = ParagraphStyle("Title", parent=body, fontName="Helvetica-Bold", fontSize=25, leading=30, spaceAfter=10)
    story = [Paragraph("Personal training<br/>Terms &amp; conditions", title), Paragraph("Updated 6 December 2026 | Matching the 3 December price list", body), Spacer(1, 6)]
    for tag, value in parser.blocks[1:]:
        if tag == "h2" and value in ("Session validity and expiry", "Payments and packages"):
            story.append(PageBreak())
        style = heading if tag == "h2" else bullet if tag == "li" else body
        story.append(Paragraph(("- " if tag == "li" else "") + pdf_text(value), style))

    def page_frame(canvas, doc):
        width, height = A4
        canvas.setFillColor(blue)
        canvas.rect(0, height - 8, width, 8, fill=1, stroke=0)
        canvas.setFont("Helvetica-Bold", 11)
        canvas.drawString(48, height - 38, "DL COACHING")
        canvas.setStrokeColor(colors.HexColor("#D8E3EB"))
        canvas.line(48, 43, width - 48, 43)
        canvas.setFillColor(ink)
        canvas.setFont("Helvetica", 8)
        canvas.drawString(48, 29, VERSION + " | darrylslab.com")
        canvas.drawRightString(width - 48, 29, f"Page {doc.page}")

    doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=48, leftMargin=48, topMargin=61, bottomMargin=58, title="DL Coaching - Personal Training Terms and Conditions", author="DL Coaching")
    doc.build(story, onFirstPage=page_frame, onLaterPages=page_frame)
    print(OUTPUT)


if __name__ == "__main__":
    build()
