import pypdf
from xhtml2pdf import pisa
import os
from typing import Dict, Any, List
import html as html_module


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


def _esc(text: str) -> str:
    """HTML-escape user content to prevent injection."""
    if not text:
        return ""
    return html_module.escape(str(text))


def _split_name_html(name: str) -> str:
    """Render first name in gray and remaining name in black, matching the reference."""
    parts = _esc(name).split(" ", 1)
    if len(parts) == 1:
        return f'<span class="name-primary">{parts[0]}</span>'
    return f'<span class="name-muted">{parts[0]}</span> <span class="name-primary">{parts[1]}</span>'


def _date_range(start_date: str, end_date: str) -> str:
    if start_date and end_date:
        return f"{_esc(start_date)} &ndash;<br/>{_esc(end_date)}"
    return _esc(start_date or end_date)


def _build_bullets_html(bullets: List[str], class_name: str = "bullets-block") -> str:
    if not bullets:
        return ""

    bullet_html = f'<div class="{class_name}">'
    for bullet in bullets:
        bullet_html += f"""
        <div class="bullet-item">
            <span class="bullet-mark">&#9702;</span>
            <span class="bullet-text">{_esc(bullet)}</span>
        </div>
        """
    bullet_html += "</div>"
    return bullet_html


def _build_experience_html(experience: List[Dict]) -> str:
    """Build the Experience section HTML."""
    if not experience:
        return ""
    
    section_html = _section_header("Experience")
    
    for exp in experience:
        company = _esc(exp.get("company", ""))
        position = _esc(exp.get("position", ""))
        start_date = _esc(exp.get("start_date", ""))
        end_date = _esc(exp.get("end_date", ""))
        location = _esc(exp.get("location", ""))
        description_bullets = exp.get("description", [])
        
        # Location string (if available)
        location_str = f", {location}" if location else ""
        
        # Sub-headings within the experience (like "AI/ML Model Development & Optimization")
        sub_headings = exp.get("sub_headings", [])
        
        section_html += f"""
        <table class="entry-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="entry-date">{_date_range(start_date, end_date)}</td>
                <td class="entry-content">
                    <span class="entry-title">{position}</span>{f", <i>{company}</i>" if company else ""}{location_str}
                </td>
            </tr>
        </table>
        """
        
        if sub_headings:
            for sub in sub_headings:
                sub_title = _esc(sub.get("title", ""))
                sub_bullets = sub.get("bullets", [])
                section_html += f"""
                <div class="sub-heading-block">
                    <div class="bullet-item">
                        <span class="bullet-mark">&#9702;</span>
                        <span class="bullet-text"><b>{sub_title}</b>: """
                # Add first bullet inline if it exists
                if sub_bullets:
                    section_html += f"""{_esc(sub_bullets[0])}</span></div>"""
                    for bullet in sub_bullets[1:]:
                        section_html += f"""
                        <div class="bullet-item">
                            <span class="bullet-mark">&#9702;</span>
                            <span class="bullet-text">{_esc(bullet)}</span>
                        </div>
                        """
                else:
                    section_html += "</span></div>"
                section_html += "</div>"
        elif description_bullets:
            section_html += _build_bullets_html(description_bullets)
    
    return section_html


def _build_projects_html(projects: List[Dict]) -> str:
    """Build the Projects section HTML."""
    if not projects:
        return ""
    
    section_html = _section_header("Projects")
    
    for proj in projects:
        proj_name = _esc(proj.get("name", ""))
        proj_desc = _esc(proj.get("description", ""))
        proj_tech = ", ".join(proj.get("technologies", []))
        proj_bullets = proj.get("bullets", [])
        
        # Build subtitle line
        subtitle = ""
        if proj_desc:
            subtitle = f", <i>{_esc(proj_desc)}</i>" if proj_desc else ""
        
        section_html += f"""
        <table class="entry-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="entry-date">Project</td>
                <td class="entry-content">
                    <span class="entry-title">{proj_name}</span>{subtitle}
                </td>
            </tr>
        </table>
        """
        
        if proj_bullets:
            section_html += _build_bullets_html(proj_bullets)
        elif proj_tech:
            section_html += _build_bullets_html([f"Technologies: {proj_tech}"])
        elif proj_desc:
            section_html += _build_bullets_html([proj_desc])
    
    return section_html


def _build_skills_html(skills: Dict) -> str:
    """Build the Skills section HTML."""
    if not skills:
        return ""
    
    section_html = _section_header("Skills")
    section_html += '<table class="skills-table" cellpadding="0" cellspacing="0" border="0">'
    
    # Map of possible skill categories
    skill_categories = [
        ("languages", "Languages"),
        ("genai_llms", "GenAI &amp; LLMs"),
        ("frameworks_tools", "Frameworks"),
        ("frameworks", "Frameworks"),
        ("mlops_cloud", "MLOps &amp; Cloud"),
        ("databases", "Databases"),
        ("other", "Other"),
    ]
    
    rendered = set()
    for key, label in skill_categories:
        if key in rendered:
            continue
        items = skills.get(key)
        if items:
            rendered.add(key)
            if isinstance(items, list):
                val = ", ".join([_esc(s) for s in items])
            else:
                val = _esc(str(items))
            section_html += f"""
            <tr>
                <td class="skills-label">{label}</td>
                <td class="skills-val">{val}</td>
            </tr>
            """
    
    section_html += '</table>'
    return section_html


def _build_education_html(education: List[Dict]) -> str:
    """Build the Education section HTML."""
    if not education:
        return ""
    
    section_html = _section_header("Education")
    
    for edu in education:
        inst = _esc(edu.get("institution", ""))
        deg = _esc(edu.get("degree", ""))
        field = _esc(edu.get("field_of_study", ""))
        grad_date = _esc(edu.get("graduation_date", ""))
        details = _esc(edu.get("details", ""))
        location = _esc(edu.get("location", ""))
        
        degree_str = f"{deg} in {field}" if field else deg
        location_str = f", {location}" if location else ""
        
        section_html += f"""
        <table class="entry-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="entry-date">{grad_date}</td>
                <td class="entry-content">
                    <span class="entry-title">{degree_str}</span>, <i>{inst}</i>{location_str}
                </td>
            </tr>
        </table>
        """
        if details:
            section_html += f'<div class="entry-details">{details}</div>'
    
    return section_html


def _build_spoken_languages_html(spoken_languages: Any) -> str:
    """Build the Languages (spoken) section HTML."""
    if not spoken_languages:
        return ""
    
    section_html = _section_header("Languages")
    
    if isinstance(spoken_languages, list):
        langs = ", ".join([_esc(l) for l in spoken_languages])
        section_html += f"""
        <table class="entry-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="entry-date">Fluent</td>
                <td class="entry-content">{langs}</td>
            </tr>
        </table>
        """
    elif isinstance(spoken_languages, dict):
        for level, langs in spoken_languages.items():
            if isinstance(langs, list):
                val = ", ".join([_esc(l) for l in langs])
            else:
                val = _esc(str(langs))
            section_html += f"""
            <table class="entry-table" cellpadding="0" cellspacing="0" border="0">
                <tr>
                    <td class="entry-date">{_esc(level)}</td>
                    <td class="entry-content">{val}</td>
                </tr>
            </table>
            """
    else:
        section_html += f'<div class="entry-details">{_esc(str(spoken_languages))}</div>'
    
    return section_html


def _section_header(title: str) -> str:
    """Generate a section header with the thick black bar."""
    return f"""
    <table class="section-header" cellpadding="0" cellspacing="0" border="0">
        <tr>
            <td class="section-bar-cell"><div class="section-bar"></div></td>
            <td class="section-title">{_esc(title)}</td>
        </tr>
    </table>
    """


def generate_resume_pdf(resume_data: Dict[str, Any], output_path: str) -> bool:
    """Generates a professional resume PDF matching the LaTeX-style design."""
    
    # Extract data with fallbacks
    name = resume_data.get("name", "Your Name")
    title = resume_data.get("title", "")
    contact = resume_data.get("contact", {})
    summary = resume_data.get("summary", "")
    experience = resume_data.get("experience", [])
    education = resume_data.get("education", [])
    skills = resume_data.get("skills", {})
    projects = resume_data.get("projects", [])
    spoken_languages = resume_data.get("spoken_languages", None)

    # Build contact block (right-aligned, stacked)
    contact_lines = []
    if contact.get("location"):
        contact_lines.append(_esc(contact["location"]))
    if contact.get("phone"):
        phone = _esc(contact["phone"])
        contact_lines.append(f"&#9742; {phone}")
    if contact.get("email"):
        email = _esc(contact["email"])
        contact_lines.append(f"&#9993; {email}")
    if contact.get("linkedin"):
        contact_lines.append(f"&#128279; {_esc(contact['linkedin'])}")
    if contact.get("github"):
        contact_lines.append(f"&#9741; {_esc(contact['github'])}")
    if contact.get("website"):
        contact_lines.append(_esc(contact["website"]))
    
    contact_html = "<br/>".join(contact_lines)

    # Build summary section
    summary_html = ""
    if summary:
        summary_html = f"""
        {_section_header("Summary")}
        <div class="summary-text">{_esc(summary)}</div>
        """

    # Build all sections
    experience_html = _build_experience_html(experience)
    projects_html = _build_projects_html(projects)
    skills_html = _build_skills_html(skills)
    education_html = _build_education_html(education)
    spoken_languages_html = _build_spoken_languages_html(spoken_languages)

    # Title line
    title_html = f'<div class="candidate-title">{_esc(title)}</div>' if title else ""
    name_html = _split_name_html(name)

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
    <meta charset="utf-8">
    <style>
        @page {{
            size: letter;
            margin: 0.45in 0.55in 0.55in 0.55in;
            @frame footer_frame {{
                -pdf-frame-content: footer_content;
                left: 505pt;
                width: 55pt;
                top: 755pt;
                height: 14pt;
            }}
        }}
        body {{
            font-family: Arial, Helvetica, sans-serif;
            color: #111111;
            line-height: 1.22;
            font-size: 9.2pt;
            margin: 0;
            padding: 0;
        }}

        /* ---- HEADER ---- */
        .header-table {{
            width: 100%;
            margin-bottom: 44px;
        }}
        .name-cell {{
            vertical-align: top;
            padding: 0;
            width: 68%;
        }}
        .contact-cell {{
            vertical-align: top;
            text-align: right;
            font-size: 8.2pt;
            color: #222222;
            line-height: 1.2;
            padding: 0;
            font-style: italic;
            width: 32%;
        }}
        .candidate-name {{
            font-size: 30pt;
            font-weight: normal;
            margin: 0;
            padding: 0;
            line-height: 1;
        }}
        .name-muted {{
            color: #777777;
        }}
        .name-primary {{
            color: #000000;
        }}
        .candidate-title {{
            font-size: 14pt;
            font-style: italic;
            color: #111111;
            margin: 18px 0 0 0;
        }}

        /* ---- SECTION HEADER ---- */
        .section-header {{
            width: 100%;
            margin-top: 12px;
            margin-bottom: 7px;
        }}
        .section-bar-cell {{
            width: 88px;
            vertical-align: middle;
        }}
        .section-bar {{
            width: 79px;
            height: 5px;
            background-color: #000000;
        }}
        .section-title {{
            font-size: 12.5pt;
            font-weight: normal;
            color: #111111;
            vertical-align: middle;
        }}

        /* ---- SUMMARY ---- */
        .summary-text {{
            margin: 0 0 13px 0;
            text-align: justify;
            font-size: 9.4pt;
            line-height: 1.25;
        }}

        /* ---- ENTRY (Experience, Education, Projects) ---- */
        .entry-table {{
            width: 100%;
            margin-bottom: 2px;
            margin-top: 0;
        }}
        .entry-date {{
            width: 88px;
            vertical-align: top;
            font-size: 8.6pt;
            color: #111111;
            padding-right: 10px;
            text-align: right;
            line-height: 1.25;
        }}
        .entry-content {{
            vertical-align: top;
            font-size: 9.2pt;
            line-height: 1.2;
        }}
        .entry-title {{
            font-weight: bold;
            color: #111111;
            font-size: 9.4pt;
        }}
        .entry-details {{
            margin-left: 98px;
            font-size: 8.8pt;
            color: #111111;
            margin-bottom: 5px;
        }}

        /* ---- BULLETS ---- */
        .bullets-block {{
            margin-left: 98px;
            margin-top: 0;
            margin-bottom: 5px;
        }}
        .bullet-item {{
            font-size: 8.8pt;
            margin-bottom: 1.5px;
            line-height: 1.18;
        }}
        .bullet-mark {{
            color: #2e7acb;
            font-size: 10pt;
            width: 10px;
        }}
        .bullet-text {{
            color: #111111;
        }}
        
        /* ---- SUB HEADINGS (for experience) ---- */
        .sub-heading-block {{
            margin-left: 98px;
            margin-top: 0;
            margin-bottom: 5px;
        }}

        /* ---- SKILLS TABLE ---- */
        .skills-table {{
            width: 100%;
            margin-top: 0;
        }}
        .skills-label {{
            width: 88px;
            vertical-align: top;
            text-align: right;
            font-size: 8.7pt;
            color: #111111;
            padding-right: 10px;
            padding-bottom: 4px;
            line-height: 1.15;
        }}
        .skills-val {{
            vertical-align: top;
            font-size: 8.9pt;
            padding-bottom: 4px;
            line-height: 1.18;
        }}
        .footer-page-count {{
            text-align: right;
            font-size: 9pt;
            color: #777777;
            font-style: italic;
        }}
    </style>
    </head>
    <body>
        <div id="footer_content" class="footer-page-count">
            <pdf:pagenumber />/<pdf:pagecount />
        </div>

        <!-- HEADER -->
        <table class="header-table" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td class="name-cell">
                    <div class="candidate-name">{name_html}</div>
                    {title_html}
                </td>
                <td class="contact-cell">
                    {contact_html}
                </td>
            </tr>
        </table>

        <!-- SUMMARY -->
        {summary_html}

        <!-- EXPERIENCE -->
        {experience_html}

        <!-- PROJECTS -->
        {projects_html}

        <!-- SKILLS -->
        {skills_html}

        <!-- EDUCATION -->
        {education_html}

        <!-- SPOKEN LANGUAGES -->
        {spoken_languages_html}

    </body>
    </html>
    """

    # Open output file and write PDF
    with open(output_path, "w+b") as result_file:
        pisa_status = pisa.CreatePDF(html_content, dest=result_file)
    
    return not pisa_status.err
