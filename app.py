"""JSON-backed research portfolio. Run locally with python app.py."""
from pathlib import Path
from flask import Flask, abort, render_template, send_from_directory, jsonify, request
from content import read_data, public_projects, public_notes, evidence_skills, search_documents
from localization import localize_html
import cms

ROOT = Path(__file__).resolve().parent
app = Flask(__name__)


@app.after_request
def default_locale(response):
    if response.mimetype == 'text/html':
        response.set_data(localize_html(response.get_data(as_text=True)))
    return response


@app.context_processor
def shared_context():
    descriptions = {
        'intro': 'Meet Larina / Yen-Yu Chen and enter the Research & Creative Studio.',
        'index': 'LARINA — Research & Creative Studio. Human-centered AI, HCI, learning analytics and creative engineering.',
        'about': 'Yen-Yu Chen: digital learning and English background, research interests, education and project-backed skill evidence.',
        'research': 'Explore Larina\'s connected research areas, ongoing AI writing feedback study, methods and project evidence.',
        'projects': 'Search and filter research, software, educational games and creative engineering projects by Larina.',
        'works': 'Search and filter research, software, educational games and creative engineering projects by Larina.',
        'lab': 'Try UCB1, RAG, writing-feedback examples, reaction tasks and synthetic data visualizations in Larina\'s Interactive Lab.',
        'garden': 'Public editorial notes connecting behavioral data, adaptive recommendations and source-grounded explanations.',
        'cv': 'Preview Larina\'s academic CV and engineering resume, inspect project evidence and print a public-record PDF.',
        'publications': 'Larina\'s conference presentation, author-provided paper PDF, publication status and citation formats.',
        'journey': 'Follow Larina\'s documented path from English to digital learning, interactive systems and research.',
        'contact': 'Public contact resources and a local message preview for research, graduate study and engineering conversations.',
        'now': 'Curated research updates and public project changelogs from Larina\'s Research & Creative Studio.'}
    return {'nav_items': [('index', 'Home'), ('about', 'About'), ('research', 'Research'),
                         ('works', 'Projects'), ('journal', 'Journal')],
            'profile': read_data('profile'), 'all_projects': public_projects(),
            'description': descriptions.get(request.endpoint, 'Larina — Research & Creative Studio'),
            'site_origin': 'https://larinastudy01-lab.github.io/larina_portfolio',
            'updated_date': '2026-12-18', 'cms_config': cms.public_config(),
            'cms_text': cms.text, 'cms_url': cms.safe_url, 'render_blocks': cms.render_blocks}


@app.get('/')
def intro():
    return index()


@app.get('/welcome')
@app.get('/welcome/')
def welcome():
    return render_template('intro.html', title='Welcome')


@app.get('/asset/icon.webp')
def intro_avatar():
    # The supplied .webp file contains PNG data. Keep its bytes unchanged.
    return send_from_directory(ROOT / 'asset', 'icon.webp', mimetype='image/png')


@app.get('/asset/<filename>')
def door_flower(filename):
    if filename not in {'flower01.webp', 'flower03.webp'}:
        abort(404)
    # Like the portrait, these supplied .webp files contain transparent PNGs.
    return send_from_directory(ROOT / 'asset', filename, mimetype='image/png')


@app.get('/home')
@app.get('/home/')
def index():
    return render_template('index_v2.html', page='home', title='Human-centered research',
                           projects=cms.selected('projects',public_projects(),'project'),
                           research=cms.selected('research',read_data('research'),'research'), publications=cms.selected('publications',read_data('publications'),'publication'),
                           timeline=cms.selected('milestones',read_data('timeline'),'milestone'), updates=read_data('updates'),
                           home_sections=cms.sections(), articles=cms.selected('journal',cms.public_items('article'),'article'),
                           ideas=cms.selected('ideas',cms.public_items('idea'),'idea'), home_config={s['id']:s for s in cms.sections()}, highlights=cms.highlights(), interests=cms.public_items('interest'))


@app.get('/journal')
@app.get('/journal/')
def journal():
    articles = cms.public_items('article')
    categories = sorted({r.get('category', '') for r in articles} - {''})
    return render_template('journal.html', page='journal', title='Larina Journal', articles=articles, categories=categories)


@app.get('/journal/article')
@app.get('/journal/article/')
def article_reader():
    return render_template('article.html', page='journal', title='Larina Journal', item=None, kind='article', noindex=True)


@app.get('/journal/article/<slug>')
@app.get('/journal/article/<slug>/')
def journal_entry(slug):
    item = next((r for r in cms.public_items('article', listed=False) if r['slug'] == slug), None)
    if not item:
        abort(404)
    return render_template('article.html', page='journal', title=cms.text(item.get('seo_title')) or cms.text(item['title']), description=cms.text(item.get('seo_description')) or cms.text(item['summary']), item=item, kind='article', noindex=not item.get('allow_index', True))


@app.get('/ideas')
@app.get('/ideas/')
def ideas():
    return render_template('ideas.html', page='ideas', title='Idea Garden', ideas=cms.public_items('idea'))


@app.get('/ideas/view')
@app.get('/ideas/view/')
def idea_reader():
    return render_template('article.html', page='ideas', title='Idea Garden', item=None, kind='idea', noindex=True)


@app.get('/ideas/view/<slug>')
@app.get('/ideas/view/<slug>/')
def idea_entry(slug):
    item = next((r for r in cms.public_items('idea', listed=False) if r['slug'] == slug), None)
    if not item:
        abort(404)
    return render_template('article.html', page='ideas', title=cms.text(item.get('seo_title')) or cms.text(item['title']), description=cms.text(item.get('seo_description')) or cms.text(item['summary']), item=item, kind='idea', noindex=not item.get('allow_index', True))


@app.get('/admin')
@app.get('/admin/')
def admin():
    return render_template('admin.html', page='admin', title='Larina Studio', noindex=True)


@app.get('/privacy')
@app.get('/privacy/')
def privacy():
    return render_template('privacy.html', page='privacy', title='Privacy')


@app.get('/about')
@app.get('/about/')
def about():
    return render_template('about.html', page='about', title='About', timeline=read_data('timeline'), research=read_data('research'), skills=evidence_skills(), interests=cms.public_items('interest'))


@app.get('/research')
@app.get('/research/')
def research():
    return render_template('research.html', page='research', title='Research',
                           research=read_data('research'), research_updates=read_data('research_updates'),
                           projects=public_projects(), skills=evidence_skills())


@app.get('/projects')
@app.get('/projects/')
def projects():
    items = public_projects()
    fields = ['id','tags','categories','technologies','sort_year','stage','priority','featured','core','short_title','summary']
    metadata = [{key: project.get(key) for key in fields} for project in items]
    return render_template('projects.html', page='projects', title='Projects', projects=items, metadata=metadata)


@app.get('/works')
@app.get('/works/')
def works():
    return projects()


@app.get('/projects/<project_id>')
@app.get('/projects/<project_id>/')
def project_detail(project_id):
    projects = public_projects()
    project = next((p for p in projects if p['id'] == project_id), None)
    if project is None:
        abort(404)
    position = projects.index(project)
    return render_template('project_detail.html', page='projects', title=project['title'], description=project['summary'], project=project,
                           managed_content=cms.managed_item('project',project_id), previous=projects[position - 1] if position else None,
                           following=projects[position + 1] if position + 1 < len(projects) else None,
                           notes=[n for n in public_notes() if project_id in n.get('projects', [])],
                           changes=[c for c in read_data('changelogs') if c['project_id'] == project_id],
                           projects=[p for p in projects if p['id'] != project_id][:2])


@app.get('/publications')
@app.get('/publications/')
def publications():
    return render_template('publications.html', page='publications', title='Publications', publications=read_data('publications'))


@app.get('/journey')
@app.get('/journey/')
def journey():
    return render_template('journey.html', page='journey', title='Journey', timeline=read_data('timeline'))


@app.get('/contact')
@app.get('/contact/')
def contact():
    return render_template('contact_v2.html', page='contact', title='Contact')


@app.get('/lab')
@app.get('/lab/')
def lab():
    return render_template('lab.html', page='lab', title='Interactive Lab')


@app.get('/garden')
@app.get('/garden/')
def garden():
    return render_template('garden.html', page='garden', title='Research Garden', notes=public_notes())


@app.get('/garden/<note_id>')
@app.get('/garden/<note_id>/')
def note_detail(note_id):
    note = next((n for n in public_notes() if n['id'] == note_id), None)
    if not note:
        abort(404)
    return render_template('note.html', page='garden', title=note['title'], description=note['summary'], note=note)


@app.get('/cv')
@app.get('/cv/')
def cv():
    return render_template('cv.html', page='cv', title='CV & Contact', publications=read_data('publications'),
                           timeline=read_data('timeline'), skills=evidence_skills(), cv_entries=cms.public_items('cv'))


@app.get('/now')
@app.get('/now/')
def now():
    return render_template('now.html', page='now', title='Now & Changelog', updates=read_data('updates'), changes=read_data('changelogs'))


@app.get('/search-index.json')
def search_index():
    return jsonify(search_documents())


@app.errorhandler(404)
def not_found(error):
    return render_template('404.html', page='home', title='Page not found'), 404


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=False)
