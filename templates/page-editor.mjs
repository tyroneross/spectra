// Page structure is independent of video beats and authored prose.
export function validPages(pages) {
    if (!Array.isArray(pages) || pages.length > 20)
        return false;
    const ids = new Set();
    const id = value => typeof value === 'string' && value.length > 0 && value.length <= 100 && !ids.has(value) && !!ids.add(value);
    return pages.every(page => {
        if (!page || !id(page.id) || typeof page.title !== 'string' || page.title.length > 500 || !Array.isArray(page.sections) || page.sections.length > 100)
            return false;
        let previous = 1;
        return page.sections.every(section => {
            if (!section || !id(section.id) || !Number.isInteger(section.level) || section.level < 2 || section.level > 4 || section.level > previous + 1 || typeof section.heading !== 'string' || section.heading.length > 500 || typeof section.body !== 'string' || section.body.length > 100000)
                return false;
            previous = section.level;
            return true;
        });
    });
}
export function sectionEnd(sections, index) {
    let end = index + 1;
    while (end < sections.length && sections[end].level > sections[index].level)
        end++;
    return end;
}
export function parentIndex(sections, index) {
    for (let i = index - 1; i >= 0; i--)
        if (sections[i].level < sections[index].level)
            return i;
    return -1;
}
export function peers(sections, index) {
    if (!sections[index])
        return [];
    const parent = parentIndex(sections, index);
    return sections.map((_, i) => i).filter(i => sections[i].level === sections[index].level && parentIndex(sections, i) === parent);
}
export function moveSection(sections, from, to) {
    if (from === to || !sections[from] || !sections[to] || !peers(sections, from).includes(to))
        return false;
    const end = sectionEnd(sections, from), targetEnd = sectionEnd(sections, to);
    const block = sections.splice(from, end - from);
    sections.splice(from < to ? targetEnd - block.length : to, 0, ...block);
    return true;
}
export function changeDepth(sections, index, direction) {
    const end = sectionEnd(sections, index);
    if (direction === 'nest') {
        const siblings = peers(sections, index), prior = siblings[siblings.indexOf(index) - 1];
        if (prior === undefined || sections.slice(index, end).some(s => s.level >= 4))
            return false;
        sections.slice(index, end).forEach(s => s.level++);
    }
    else {
        const parent = parentIndex(sections, index);
        if (parent < 0)
            return false;
        const parentEnd = sectionEnd(sections, parent), block = sections.splice(index, end - index);
        block.forEach(s => s.level--);
        sections.splice(parentEnd - block.length, 0, ...block);
    }
    return true;
}
export function pagesFromText(text, title) {
    const pages = [];
    let page, section;
    const uid = () => crypto.randomUUID();
    for (const line of text.split('\n')) {
        const heading = /^(#{1,4})\s+(.+)$/.exec(line);
        if (heading?.[1].length === 1) {
            page = { id: uid(), title: heading[2], sections: [] };
            pages.push(page);
            section = null;
            continue;
        }
        if (!page) {
            page = { id: uid(), title, sections: [] };
            pages.push(page);
        }
        if (heading) {
            const previous = page.sections.at(-1)?.level || 1;
            section = { id: uid(), level: Math.min(heading[1].length, previous + 1), heading: heading[2], body: '' };
            page.sections.push(section);
        }
        else {
            if (!section && !line.trim())
                continue;
            if (!section) {
                section = { id: uid(), level: 2, heading: 'Opening', body: '' };
                page.sections.push(section);
            }
            section.body += (section.body ? '\n' : '') + line;
        }
    }
    if (!pages.length)
        pages.push({ id: uid(), title, sections: [] });
    pages.forEach(p => p.sections.forEach(s => s.body = s.body.trim()));
    if (!validPages(pages))
        throw Error('This text exceeds the page editor limits. The original draft is unchanged.');
    return pages;
}
export function pageMarkdown(pages) {
    return pages.map(page => ['# ' + page.title, ...page.sections.map(s => '#'.repeat(s.level) + ' ' + s.heading + '\n\n' + s.body)].join('\n\n')).join('\n\n') + '\n';
}
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const copy = value => JSON.parse(JSON.stringify(value));
export function createPageEditor(root, { getPages, change, notify, fromText, download }) {
    let pageId, dragging, removal, history = [], restoringFocus = false;
    const button = (action, label, extra = '') => `<button type="button" data-page-action="${action}" ${extra}>${label}</button>`;
    const current = () => getPages().find(p => p.id === pageId) || getPages()[0];
    const checkpoint = () => {
        history.push(copy(getPages()));
        if (history.length > 30)
            history.shift();
    };
    const commit = () => { change(getPages()); render(); };
    function render() {
        const pages = getPages(), page = current();
        pageId = page?.id;
        const pageOptions = pages.map((p, i) => `<button type="button" data-page-open="${esc(p.id)}" aria-current="${p.id === pageId ? 'page' : 'false'}"><span>${i + 1}.</span> <span>${esc(p.title || 'Untitled page')}</span></button>`).join('');
        function sections(start, end) {
            let html = '';
            for (let i = start; i < end;) {
                const s = page.sections[i], next = sectionEnd(page.sections, i), siblings = peers(page.sections, i), pos = siblings.indexOf(i);
                html += `<article class="page-section" data-section-id="${esc(s.id)}" data-level="${s.level}"><div class="section-top"><span class="heading-level">H${s.level}</span><label class="section-heading"><span class="page-sr">Heading</span><textarea rows="1" data-section-field="heading" maxlength="500" placeholder="Section heading">${esc(s.heading)}</textarea></label><div class="section-moves">${button('drag', '⠿', 'draggable="true" aria-label="Drag section; only sibling sections can swap"')}${button('up', '↑', `aria-label="Move ${esc(s.heading || 'section')} earlier" ${pos === 0 ? 'disabled' : ''}`)}${button('down', '↓', `aria-label="Move ${esc(s.heading || 'section')} later" ${pos === siblings.length - 1 ? 'disabled' : ''}`)}</div></div><label class="section-body"><span>Content</span><textarea data-section-field="body" maxlength="100000" placeholder="Add the content that belongs under this heading…">${esc(s.body)}</textarea></label><details class="section-options"><summary>Section actions</summary><div>${button('child', 'Add subsection', s.level === 4 ? 'disabled' : '')}${button('nest', 'Nest', pos === 0 || page.sections.slice(i, next).some(s => s.level >= 4) ? 'disabled' : '')}${button('unnest', 'Unnest', s.level === 2 ? 'disabled' : '')}${button('remove', removal === s.id ? 'Confirm remove section + children' : 'Remove section', 'class="page-danger"')}${removal === s.id ? button('cancel', 'Cancel') : ''}</div></details>${next > i + 1 ? `<div class="section-children" aria-label="Subsections of ${esc(s.heading)}">${sections(i + 1, next)}</div>` : ''}</article>`;
                i = next;
            }
            return html;
        }
        root.innerHTML = `<div class="page-editor-layout"><details class="page-index" ${matchMedia('(min-width:960px)').matches ? 'open' : ''}><summary>Pages &amp; sections</summary><nav aria-label="Pages">${pageOptions}</nav>${button('add-page', 'Add page')}${page ? `<nav class="section-index" aria-label="Sections in this page">${page.sections.map(s => `<button type="button" data-section-jump="${esc(s.id)}" style="--depth:${s.level - 2}"><span>H${s.level}</span> ${esc(s.heading || 'Untitled section')}</button>`).join('')}</nav>` : ''}</details><div class="page-canvas"><div class="page-editor-actions">${button('undo', 'Undo section edit', history.length ? '' : 'disabled')}<details class="page-actions-menu"><summary>Page actions</summary><div>${button('import', 'Use writing draft')}${button('download', 'Download page Markdown')}${page ? button('page-up', 'Move page earlier', pages.indexOf(page) === 0 ? 'disabled' : '') + button('page-down', 'Move page later', pages.indexOf(page) === pages.length - 1 ? 'disabled' : '') + button('delete-page', removal === page.id ? 'Confirm remove page' : 'Remove page', 'class="page-danger"') + (removal === page.id ? button('cancel', 'Cancel') : '') : ''}</div></details></div>${page ? `<header class="page-heading"><label><span>Page ${pages.indexOf(page) + 1} of ${pages.length} · H1</span><textarea rows="1" data-page-title maxlength="500" aria-label="Page title">${esc(page.title)}</textarea></label></header><div class="page-sections">${sections(0, page.sections.length)}</div>${button('add-section', 'Add section')}` : `<p class="page-empty">Start a page, or use your writing draft. The essay and video outline stay available.</p>${button('add-page', 'Add the first page')}`}</div></div>`;
        root.querySelectorAll('button').forEach((button, index) => { button.id = 'spectra-page-control-' + index; button.addEventListener('click', handleClick); });
        fitHeadings();
    }
    function fitHeadings() { root.querySelectorAll('.section-heading textarea,.page-heading textarea').forEach(el => { el.style.height = 'auto'; el.style.height = Math.max(44, el.scrollHeight + 2) + 'px'; }); }
    root.addEventListener('focusin', e => {
        if (!restoringFocus && e.target.matches('input,textarea'))
            checkpoint();
    });
    root.addEventListener('input', e => {
        const page = current();
        if (!page)
            return;
        if (e.target.hasAttribute('data-page-title')) {
            page.title = e.target.value;
            root.querySelector(`[data-page-open="${CSS.escape(page.id)}"] span:last-child`).textContent = page.title || 'Untitled page';
        }
        else {
            const s = page.sections.find(s => s.id === e.target.closest('[data-section-id]')?.dataset.sectionId);
            if (!s)
                return;
            s[e.target.dataset.sectionField] = e.target.value;
            if (e.target.dataset.sectionField === 'heading') {
                const link = [...root.querySelectorAll('[data-section-jump]')].find(el => el.dataset.sectionJump === s.id);
                if (link)
                    link.textContent = 'H' + s.level + ' ' + s.heading;
            }
        }
        removal = null;
        fitHeadings();
        change(getPages());
    });
    function handleClick(e) {
        const open = e.target.closest('[data-page-open]');
        if (open) {
            pageId = open.dataset.pageOpen;
            removal = null;
            render();
            return;
        }
        const jump = e.target.closest('[data-section-jump]');
        if (jump) {
            const node = [...root.querySelectorAll('[data-section-id]')].find(n => n.dataset.sectionId === jump.dataset.sectionJump);
            node?.querySelector('textarea')?.focus();
            return;
        }
        const control = e.target.closest('[data-page-action]');
        if (!control || control.disabled)
            return;
        const action = control.dataset.pageAction, pages = getPages(), page = current(), index = page?.sections.findIndex(s => s.id === control.closest('[data-section-id]')?.dataset.sectionId);
        if (action === 'drag')
            return;
        if (action === 'download') {
            download(pageMarkdown(pages));
            return;
        }
        if (action === 'import') {
            if (!confirm('Replace the page structure with the writing draft? The original writing draft stays available.'))
                return;
            try {
                const parsed = fromText();
                checkpoint();
                change(parsed);
                render();
            }
            catch (error) {
                notify(error.message);
            }
            return;
        }
        if (action === 'undo') {
            if (history.length) {
                change(history.pop());
                render();
            }
            return;
        }
        if (action === 'cancel') {
            removal = null;
            render();
            return;
        }
        if (action === 'remove' || action === 'delete-page') {
            const target = action === 'remove' ? page.sections[index]?.id : page?.id;
            if (removal !== target) {
                removal = target;
                render();
                const option = [...root.querySelectorAll('[data-section-id]')].find(n => n.dataset.sectionId === target)?.querySelector('.section-options');
                if (option)
                    option.open = true;
                if (action === 'delete-page')
                    root.querySelector('.page-actions-menu').open = true;
                return;
            }
            checkpoint();
            if (action === 'remove')
                page.sections.splice(index, sectionEnd(page.sections, index) - index);
            else
                pages.splice(pages.indexOf(page), 1);
            removal = null;
            commit();
            return;
        }
        checkpoint();
        let focus;
        if (action === 'add-page') {
            if (pages.length >= 20) {
                history.pop();
                notify('Up to 20 pages are supported.');
                return;
            }
            const p = { id: crypto.randomUUID(), title: 'Untitled page', sections: [] };
            pages.push(p);
            pageId = p.id;
        }
        else if (action === 'page-up' || action === 'page-down') {
            const i = pages.indexOf(page), to = i + (action === 'page-up' ? -1 : 1);
            if (to >= 0 && to < pages.length)
                pages.splice(to, 0, pages.splice(i, 1)[0]);
        }
        else if (action === 'add-section' || action === 'child') {
            if (page.sections.length >= 100) {
                history.pop();
                notify('Up to 100 sections per page are supported.');
                return;
            }
            const section = { id: crypto.randomUUID(), level: action === 'child' ? page.sections[index].level + 1 : 2, heading: 'Untitled section', body: '' };
            page.sections.splice(action === 'child' ? sectionEnd(page.sections, index) : page.sections.length, 0, section);
            focus = section.id;
        }
        else if (action === 'up' || action === 'down') {
            focus = page.sections[index].id;
            const siblings = peers(page.sections, index), to = siblings[siblings.indexOf(index) + (action === 'up' ? -1 : 1)];
            if (!moveSection(page.sections, index, to)) {
                history.pop();
                return;
            }
        }
        else if (action === 'nest' || action === 'unnest') {
            if (!changeDepth(page.sections, index, action)) {
                history.pop();
                notify('This move would skip a parent or exceed H4.');
                return;
            }
        }
        else {
            history.pop();
            return;
        }
        commit();
        if (focus) {
            restoringFocus = true;
            try {
                [...root.querySelectorAll('[data-section-id]')].find(n => n.dataset.sectionId === focus)?.querySelector('textarea')?.focus();
            }
            finally {
                restoringFocus = false;
            }
        }
    }
    root.addEventListener('dragstart', e => {
        if (!e.target.matches('[data-page-action="drag"]'))
            return;
        dragging = e.target.closest('[data-section-id]').dataset.sectionId;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragging);
    });
    root.addEventListener('dragover', e => {
        if (dragging)
            e.preventDefault();
    });
    root.addEventListener('drop', e => {
        if (!dragging)
            return;
        e.preventDefault();
        const page = current(), target = e.target.closest('[data-section-id]')?.dataset.sectionId, from = page.sections.findIndex(s => s.id === dragging), to = page.sections.findIndex(s => s.id === target);
        dragging = null;
        if (from === to)
            return;
        if (!peers(page.sections, from).includes(to)) {
            notify('Move within the same parent. Use Nest or Unnest to change heading level.');
            return;
        }
        checkpoint();
        moveSection(page.sections, from, to);
        commit();
    });
    root.addEventListener('dragend', () => dragging = null);
    return { render };
}
