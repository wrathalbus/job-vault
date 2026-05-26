import pypdf
from xhtml2pdf import pisa
import os
from typing import Dict, Any

def extract_text_from_pdf(file_path: str) -> str:
    """Extracts all text from a PDF document."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")
    
    reader = pypdf.PdfReader(file_path)
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text.strip()

def generate_resume_pdf(resume_data: Dict[str, Any], output_path: str) -> bool:
    """Generates a professional resume PDF from structured data using xhtml2pdf."""
    
    # Extract data with fallbacks
    name = resume_data.get("name", "Your Name")
    contact = resume_data.get("contact", {})
    summary = resume_data.get("summary", "")
    experience = resume_data.get("experience", [])
    education = resume_data.get("education", [])
    skills = resume_data.get("skills", {})
    projects = resume_data.get("projects", [])

    # Format contact items
    contact_parts = []
    if contact.get("email"):
        contact_parts.append(contact["email"])
    if contact.get("phone"):
        contact_parts.append(contact["phone"])
    if contact.get("location"):
        contact_parts.append(contact["location"])
    if contact.get("linkedin"):
        contact_parts.append(f"LinkedIn: {contact['linkedin']}")
    if contact.get("github"):
        contact_parts.append(f"GitHub: {contact['github']}")
    if contact.get("website"):
        contact_parts.append(contact["website"])
    
    contact_str = " | ".join(contact_parts)

    # Build HTML string
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
    <meta charset="utf-8">
    <style>
        @page {{
            size: letter;
            margin: 0.5in;
        }}
        body {{
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #2D3748;
            line-height: 1.4;
            font-size: 9.5pt;
        }}
        .header {{
            text-align: center;
            margin-bottom: 12px;
        }}
        h1 {{
            font-size: 22pt;
            margin: 0 0 4px 0;
            color: #1A365D;
            letter-spacing: 0.5px;
        }}
        .contact-bar {{
            font-size: 8.5pt;
            color: #4A5568;
            margin-bottom: 8px;
            border-bottom: 1.5px solid #2B6CB0;
            padding-bottom: 6px;
            text-align: center;
        }}
        .section-title {{
            font-size: 11pt;
            font-weight: bold;
            color: #1A365D;
            text-transform: uppercase;
            border-bottom: 0.75px solid #CBD5E0;
            margin-top: 14px;
            margin-bottom: 6px;
            padding-bottom: 2px;
            letter-spacing: 0.5px;
        }}
        .summary {{
            margin-bottom: 10px;
            text-align: justify;
        }}
        .item-table {{
            width: 100%;
            margin-bottom: 1px;
        }}
        .item-title {{
            font-weight: bold;
            color: #2D3748;
            font-size: 10pt;
        }}
        .item-subtitle {{
            font-style: italic;
            color: #4A5568;
            font-size: 9.5pt;
        }}
        .item-date {{
            text-align: right;
            color: #4A5568;
            font-size: 9pt;
        }}
        ul {{
            margin: 2px 0 6px 15px;
            padding: 0;
        }}
        li {{
            margin-bottom: 2px;
            text-align: justify;
        }}
        .skills-table {{
            width: 100%;
            margin-top: 4px;
        }}
        .skills-row {{
            margin-bottom: 3px;
        }}
        .skills-label {{
            font-weight: bold;
            width: 20%;
            vertical-align: top;
            color: #2D3748;
        }}
        .skills-val {{
            width: 80%;
            vertical-align: top;
        }}
    </style>
    </head>
    <body>
        <div class="header">
            <h1>{name}</h1>
            <div class="contact-bar">{contact_str}</div>
        </div>

        {f'<div class="section-title">Professional Summary</div><div class="summary">{summary}</div>' if summary else ''}

        {f'<div class="section-title">Work Experience</div>' if experience else ''}
    """

    for exp in experience:
        company = exp.get("company", "")
        position = exp.get("position", "")
        start_date = exp.get("start_date", "")
        end_date = exp.get("end_date", "")
        description_bullets = exp.get("description", [])

        bullets_html = "".join([f"<li>{bullet}</li>" for bullet in description_bullets])

        html_content += f"""
        <table class="item-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="item-title">{position}</td>
                <td class="item-date">{start_date} &ndash; {end_date}</td>
            </tr>
            <tr>
                <td class="item-subtitle" colspan="2">{company}</td>
            </tr>
        </table>
        <ul>
            {bullets_html}
        </ul>
        """

    if projects:
        html_content += '<div class="section-title">Projects</div>'
        for proj in projects:
            proj_name = proj.get("name", "")
            proj_desc = proj.get("description", "")
            proj_tech = ", ".join(proj.get("technologies", []))
            proj_link = proj.get("link", "")
            
            tech_html = f" | <i>Technologies: {proj_tech}</i>" if proj_tech else ""
            link_html = f" (&nbsp;<a href='{proj_link}' style='text-decoration:none; color:#2B6CB0;'>Link</a>&nbsp;)" if proj_link else ""
            
            html_content += f"""
            <table class="item-table" cellpadding="0" cellspacing="0" border="0">
                <tr>
                    <td class="item-title">{proj_name}{link_html}</td>
                    <td class="item-date">{tech_html}</td>
                </tr>
            </table>
            <div style="margin-left: 5px; margin-bottom: 6px;">{proj_desc}</div>
            """

    if skills:
        html_content += '<div class="section-title">Skills</div>'
        html_content += '<table class="skills-table" cellpadding="0" cellspacing="0" border="0">'
        
        languages = ", ".join(skills.get("languages", []))
        frameworks = ", ".join(skills.get("frameworks_tools", []))
        other = ", ".join(skills.get("other", []))

        if languages:
            html_content += f"""
            <tr class="skills-row">
                <td class="skills-label">Languages:</td>
                <td class="skills-val">{languages}</td>
            </tr>
            """
        if frameworks:
            html_content += f"""
            <tr class="skills-row">
                <td class="skills-label">Frameworks & Tools:</td>
                <td class="skills-val">{frameworks}</td>
            </tr>
            """
        if other:
            html_content += f"""
            <tr class="skills-row">
                <td class="skills-label">Other:</td>
                <td class="skills-val">{other}</td>
            </tr>
            """
        html_content += '</table>'

    if education:
        html_content += '<div class="section-title">Education</div>'
        for edu in education:
            inst = edu.get("institution", "")
            deg = edu.get("degree", "")
            field = edu.get("field_of_study", "")
            grad_date = edu.get("graduation_date", "")
            details = edu.get("details", "")

            degree_str = f"{deg} in {field}" if field else deg
            details_html = f"<div style='margin-left: 5px; font-size:9pt; color:#4A5568;'>{details}</div>" if details else ""

            html_content += f"""
            <table class="item-table" cellpadding="0" cellspacing="0" border="0">
                <tr>
                    <td class="item-title">{degree_str}</td>
                    <td class="item-date">{grad_date}</td>
                </tr>
                <tr>
                    <td class="item-subtitle" colspan="2">{inst}</td>
                </tr>
            </table>
            {details_html}
            <div style="margin-bottom: 5px;"></div>
            """

    html_content += """
    </body>
    </html>
    """

    # Open output file and write PDF
    with open(output_path, "w+b") as result_file:
        pisa_status = pisa.CreatePDF(html_content, dest=result_file)
    
    return not pisa_status.err
