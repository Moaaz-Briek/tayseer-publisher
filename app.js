(() => {
    'use strict'

    const NAMES = { fb: 'فيسبوك', ig: 'إنستغرام', x: 'إكس', snap: 'سناب شات' }
    const days = window.DAYS || []
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date())
    let selected = (days.find((d) => d.date >= today) || days[days.length - 1] || {}).date

    const $ = (id) => document.getElementById(id)
    const el = (tag, attrs = {}, ...kids) => {
        const n = document.createElement(tag)
        for (const [k, v] of Object.entries(attrs)) {
            if (v === null || v === undefined || v === false) continue
            if (k === 'text') n.textContent = v
            else if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
            else n.setAttribute(k, v === true ? '' : v)
        }
        n.append(...kids.flat(Infinity).filter(Boolean))
        return n
    }

    const store = {
        get: (k) => { try { return localStorage.getItem(k) === '1' } catch { return false } },
        set: (k, v) => { try { localStorage.setItem(k, v ? '1' : '0') } catch { /* private window */ } },
    }

    let timer
    const toast = (text) => {
        const t = $('toast')
        t.textContent = text
        t.hidden = false
        clearTimeout(timer)
        timer = setTimeout(() => { t.hidden = true }, 1800)
    }

    const copy = async (text) => {
        try { await navigator.clipboard.writeText(text) } catch {
            const ta = el('textarea')
            ta.value = text
            document.body.append(ta)
            ta.select()
            const ok = document.execCommand('copy')
            ta.remove()
            if (!ok) return toast('لم يتم النسخ، انسخ يدويًا')
        }
        toast('تم النسخ')
    }

    // Phones: hand the original file to the share sheet (Instagram, Snapchat, gallery...).
    const canShare = () => {
        try { return navigator.canShare && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }) } catch { return false }
    }
    const share = async (image) => {
        try {
            const blob = await (await fetch(image.file)).blob()
            await navigator.share({ files: [new File([blob], image.name, { type: blob.type })] })
        } catch (e) {
            if (e.name !== 'AbortError') toast('المشاركة لم تنجح، استعمل تحميل')
        }
    }

    const fmtTime = (hm) => {
        const [h, m] = hm.split(':').map(Number)
        return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'صباحًا' : h < 15 ? 'ظهرًا' : 'مساءً'}`
    }
    const fmtDate = (iso) => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'))

    const imageCard = (image) => el('figure', {},
        el('a', { href: image.file, target: '_blank', rel: 'noopener' }, el('img', { src: image.file, alt: image.label, loading: 'lazy' })),
        el('figcaption', { text: image.label }),
        el('div', { class: 'actions' },
            el('a', { class: 'btn primary', href: image.file, download: image.name, text: 'تحميل' }),
            canShare() ? el('button', { class: 'btn', type: 'button', onclick: () => share(image), text: 'مشاركة' }) : null))

    const textRow = (who, text, ltr) => el('div', { class: 'box' },
        el('div', { class: 'row' }, el('strong', { text: who }), el('button', { class: 'btn primary', type: 'button', onclick: () => copy(text), text: 'نسخ' })),
        el('pre', { dir: ltr ? 'ltr' : 'auto', text }))

    const doneRow = (day, slot) => el('div', { class: 'done' }, el('span', { text: 'نشرت:' }), Object.entries(NAMES).map(([k, name]) => {
        const key = `done:${day.date}:${slot.time}:${k}`
        const box = el('input', { type: 'checkbox', onchange: (e) => store.set(key, e.target.checked) })
        box.checked = store.get(key)
        return el('label', {}, box, name)
    }))

    const slotCard = (day, slot) => {
        const captions = Object.entries(slot.captions || {})
        const links = Object.entries(slot.links || {})
        return el('article', {},
            el('div', { class: 'head' }, el('span', { class: 'time', text: fmtTime(slot.time) }), el('h2', { text: slot.title })),
            slot.note ? el('p', { class: 'note', text: slot.note }) : null,
            el('div', { class: 'images' }, slot.images.map(imageCard)),
            el('h3', { text: 'الكابشنات' }),
            captions.length ? captions.map(([k, v]) => textRow(NAMES[k] || k, v)) : el('p', { class: 'note', text: 'لا كابشن جاهز لهذا المنشور.' }),
            links.length ? [el('h3', { text: 'رابط ملصق الستوري' }), links.map(([k, v]) => textRow(NAMES[k] || k, v, true))] : null,
            doneRow(day, slot))
    }

    const render = () => {
        $('days').replaceChildren(...days.map((d) => el('button', {
            type: 'button', class: 'btn day', 'aria-pressed': d.date === selected ? 'true' : 'false',
            onclick: () => { selected = d.date; render() },
            text: `${d.weekday} ${fmtDate(d.date)}${d.date === today ? ' · اليوم' : ''}`,
        })))
        const day = days.find((d) => d.date === selected)
        $('slots').replaceChildren(...(day ? day.slots.map((s) => slotCard(day, s)) : [el('p', { class: 'note', text: 'لا يوجد شغل مجهّز حاليًا.' })]))
    }

    render()
})()
