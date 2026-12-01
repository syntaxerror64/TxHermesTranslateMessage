/**
 * Translate Guard — desktop half.
 *
 * ▾ chevron next to the send/voice cluster (COMPOSER_AREAS.actions) opens a
 * menu: autotranslate switch + target language (en default, zh). With
 * autotranslate on, COMPOSER_AREAS.middleware rewrites the outgoing draft via
 * the plugin's own backend (`/api/plugins/translate-guard/translate`, a
 * cascade of Google → Mozhi → SimplyTranslate → Lingva → MyMemory), so the
 * chat stores the TRANSLATED message. The original↔translated pair is kept in
 * plugin storage; an icon injected into the edit composer toggles between
 * them (the edit composer has no plugin slot, hence the DOM injection).
 *
 * Settings ▸ Plugins ▸ Translate Guard mirrors the switch/language and shows
 * live engine (circuit-breaker) health.
 */
import {
  Codicon,
  COMPOSER_AREAS,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tip,
  host,
  usePluginI18n
} from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

const ID = 'translate-guard'

const LANGS = [
  { code: 'af', label: 'Afrikaans' },
  { code: 'sq', label: 'Shqip' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'ar', label: 'العربية' },
  { code: 'hy', label: 'Հայերեն' },
  { code: 'az', label: 'Azərbaycan' },
  { code: 'eu', label: 'Euskara' },
  { code: 'be', label: 'Беларуская' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'bs', label: 'Bosanski' },
  { code: 'bg', label: 'Български' },
  { code: 'ca', label: 'Català' },
  { code: 'ceb', label: 'Cebuano' },
  { code: 'zh', label: '中文' },
  { code: 'co', label: 'Corsu' },
  { code: 'hr', label: 'Hrvatski' },
  { code: 'cs', label: 'Čeština' },
  { code: 'da', label: 'Dansk' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'en', label: 'English' },
  { code: 'eo', label: 'Esperanto' },
  { code: 'et', label: 'Eesti' },
  { code: 'fa', label: 'فارسی' },
  { code: 'fi', label: 'Suomi' },
  { code: 'fr', label: 'Français' },
  { code: 'fy', label: 'Frysk' },
  { code: 'gl', label: 'Galego' },
  { code: 'ka', label: 'ქართული' },
  { code: 'de', label: 'Deutsch' },
  { code: 'el', label: 'Ελληνικά' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'ht', label: 'Kreyòl ayisyen' },
  { code: 'ha', label: 'Hausa' },
  { code: 'haw', label: 'ʻŌlelo Hawaiʻi' },
  { code: 'he', label: 'עברית' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'hmn', label: 'Hmoob' },
  { code: 'hu', label: 'Magyar' },
  { code: 'is', label: 'Íslenska' },
  { code: 'ig', label: 'Igbo' },
  { code: 'id', label: 'Indonesia' },
  { code: 'ga', label: 'Gaeilge' },
  { code: 'it', label: 'Italiano' },
  { code: 'ja', label: '日本語' },
  { code: 'jv', label: 'Jawa' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'kk', label: 'Қазақ' },
  { code: 'km', label: 'ខ្មែរ' },
  { code: 'rw', label: 'Kinyarwanda' },
  { code: 'ko', label: '한국어' },
  { code: 'ku', label: 'Kurdî' },
  { code: 'ky', label: 'Кыргызча' },
  { code: 'lo', label: 'ລາວ' },
  { code: 'la', label: 'Latina' },
  { code: 'lv', label: 'Latviešu' },
  { code: 'lt', label: 'Lietuvių' },
  { code: 'lb', label: 'Lëtzebuergesch' },
  { code: 'mk', label: 'Македонски' },
  { code: 'mg', label: 'Malagasy' },
  { code: 'ms', label: 'Melayu' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'mt', label: 'Malti' },
  { code: 'mi', label: 'Māori' },
  { code: 'mr', label: 'मराठी' },
  { code: 'mn', label: 'Монгол' },
  { code: 'my', label: 'မြန်မာ' },
  { code: 'ne', label: 'नेपाली' },
  { code: 'no', label: 'Norsk' },
  { code: 'ny', label: 'Chichewa' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
  { code: 'ps', label: 'پښتو' },
  { code: 'pl', label: 'Polski' },
  { code: 'pt', label: 'Português' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'ro', label: 'Română' },
  { code: 'ru', label: 'Русский' },
  { code: 'sm', label: 'Samoa' },
  { code: 'gd', label: 'Gàidhlig' },
  { code: 'sr', label: 'Српски' },
  { code: 'st', label: 'Sesotho' },
  { code: 'sn', label: 'Shona' },
  { code: 'sd', label: 'سنڌي' },
  { code: 'si', label: 'සිංහල' },
  { code: 'sk', label: 'Slovenčina' },
  { code: 'sl', label: 'Slovenščina' },
  { code: 'so', label: 'Soomaali' },
  { code: 'es', label: 'Español' },
  { code: 'su', label: 'Sunda' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'sv', label: 'Svenska' },
  { code: 'tl', label: 'Filipino' },
  { code: 'tg', label: 'Тоҷикӣ' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'tt', label: 'Татарча' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'th', label: 'ไทย' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'tk', label: 'Türkmen' },
  { code: 'uk', label: 'Українська' },
  { code: 'ur', label: 'اردو' },
  { code: 'ug', label: 'ئۇيغۇرچە' },
  { code: 'uz', label: 'Oʻzbek' },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'cy', label: 'Cymraeg' },
  { code: 'xh', label: 'isiXhosa' },
  { code: 'yi', label: 'ייִדיש' },
  { code: 'yo', label: 'Yorùbá' },
  { code: 'zu', label: 'isiZulu' }
]

// The classic Google-Translate glyph (文 + A) — recognizable, no asset needed.
const TRANSLATE_GLYPH =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">' +
  '<path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/>' +
  '</svg>'

const CHEVRON_GLYPH =
  '<svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor" aria-hidden="true">' +
  '<path d="M4.5 6.5 8 10l3.5-3.5.9.9L8 11.8 3.6 7.4z"/></svg>'

// --------------------------------------------------------------------------- //
// Shared state (settings + a tiny pub/sub so the menu and the settings page
// stay in sync across surfaces)
// --------------------------------------------------------------------------- //

let ctx = null
const listeners = new Set()
const DEFAULTS = { enabled: true, to: 'en', incoming: true, incomingTo: 'ru' }
let settings = { ...DEFAULTS }

function emit() {
  listeners.forEach(listener => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function useSettings() {
  return useSyncExternalStore(
    subscribe,
    () => settings,
    () => settings
  )
}

function saveSettings(patch) {
  const prevIncoming = settings.incoming
  settings = { ...settings, ...patch }
  ctx.storage.set('local.settings', settings)
  if (patch.incoming === false || patch.incomingTo !== undefined) {
    // Language changed or auto off — drop stale blocks; the scanner re-applies.
    document.querySelectorAll('.tg-translation').forEach(node => node.remove())
  }
  if (patch.incoming !== undefined && patch.incoming !== prevIncoming) incomingEpoch++
  emit()
}

const PAIRS_KEY = 'local.pairs'
const PAIRS_MAX = 100

/** Remember translated → original so the edit-composer toggle can go back. */
function rememberPair(translated, original) {
  const pairs = ctx.storage.get(PAIRS_KEY, {})
  pairs[translated] = original
  const keys = Object.keys(pairs)
  if (keys.length > PAIRS_MAX) {
    for (const key of keys.slice(0, keys.length - PAIRS_MAX)) delete pairs[key]
  }
  ctx.storage.set(PAIRS_KEY, pairs)
}

// --------------------------------------------------------------------------- //
// Composer menu (▾) — search + favorites language picker
// --------------------------------------------------------------------------- //

function TranslateMenu() {
  const t = usePluginI18n(ID)
  const current = useSettings()
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(0)
  const [favorites, setFavorites] = useState(() => {
    const stored = ctx.storage.get('local.langFavorites', [])
    return Array.isArray(stored) ? stored : []
  })
  const searchRef = useRef(null)

  // Fold case AND match the autonym: labels are Latin ("Russian") while a
  // Russian user types "русский" — the language's own name is the label here.
  const needle = search.trim().toLowerCase()
  const filtered = needle
    ? LANGS.filter(lang =>
        lang.label.toLowerCase().includes(needle) ||
        lang.code.includes(needle)
      )
    : LANGS

  // Separate favorites and others; favorites first
  const favSet = new Set(favorites)
  const favLangs = filtered.filter(lang => favSet.has(lang.code))
  const otherLangs = filtered.filter(lang => !favSet.has(lang.code))
  // Flat list in render order — arrow keys walk this.
  const rows = [
    ...favLangs.map(lang => ({ kind: 'lang', lang })),
    ...otherLangs.map(lang => ({ kind: 'lang', lang }))
  ]

  const selectLang = code => {
    saveSettings({ to: code })
    setOpen(false)
  }

  const toggleFav = code => {
    const next = favSet.has(code)
      ? favorites.filter(c => c !== code)
      : [...favorites, code]
    setFavorites(next)
    ctx.storage.set('local.langFavorites', next)
  }

  const reset = () => {
    setSearch('')
    setActive(0)
  }

  // Every keystroke re-filters; keep the highlight on row 0.
  const onSearch = value => {
    setSearch(value)
    setActive(0)
  }

  // Arrow keys cycle through the visible languages
  const onKeyDown = event => {
    if (rows.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(i => (i + 1) % rows.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(i => (i - 1 + rows.length) % rows.length)
    } else if (event.key === 'Enter' && rows[active]) {
      event.preventDefault()
      selectLang(rows[active].lang.code)
    }
  }

  return jsxs(Popover, {
    open,
    onOpenChange: value => {
      setOpen(value)
      if (!value) reset()
    },
    children: [
      jsx(PopoverTrigger, {
        asChild: true,
        children: jsx('button', {
          type: 'button',
          title: t('menuTip'),
          'aria-label': t('menuTip'),
          className:
            'inline-flex h-6 items-center gap-0.5 rounded-md px-1 text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground',
          // The actions slot renders BEFORE the controls row; order lifts us after the send cluster.
          style: { order: 1 },
          children: [
            jsx('span', {
              dangerouslySetInnerHTML: { __html: TRANSLATE_GLYPH },
              style: { display: 'inline-flex' }
            }),
            jsx('span', {
              dangerouslySetInnerHTML: { __html: CHEVRON_GLYPH },
              style: { display: 'inline-flex', opacity: 0.7 }
            })
          ]
        })
      }),
      jsx(PopoverContent, {
        align: 'start',
        className: 'w-72 p-0',
        onOpenAutoFocus: event => {
          event.preventDefault()
          searchRef.current?.focus()
        },
        children: [
          jsx('div', {
            className: 'flex flex-col gap-1.5 p-1.5',
            children: [
              jsx(SearchField, {
                placeholder: t('searchLanguage'),
                value: search,
                onChange: onSearch,
                containerClassName: 'w-full',
                inputRef: searchRef,
                onKeyDown
              }),
              jsx('div', {
                className: 'flex items-center justify-between gap-3 px-1',
                children: [
                  jsx('span', { className: 'text-xs', children: t('autoTranslate') }),
                  jsx(Switch, {
                    checked: current.enabled,
                    onCheckedChange: value => saveSettings({ enabled: value })
                  })
                ]
              }),
              jsx('div', {
                className: 'flex items-center justify-between gap-3 px-1',
                children: [
                  jsx('span', { className: 'text-xs', children: t('incomingAutoMenu') }),
                  jsx(Switch, {
                    checked: current.incoming,
                    onCheckedChange: value => saveSettings({ incoming: value })
                  })
                ]
              })
            ]
          }),
          jsx('div', { className: 'h-px bg-(--ui-stroke-tertiary)' }),
          jsx(LangList, {
            listId,
            groups: [
              favLangs.length > 0
                ? { label: t('favorites'), langs: favLangs }
                : null,
              otherLangs.length > 0
                ? { label: t('allLanguages'), langs: otherLangs }
                : null
            ].filter(Boolean),
            active,
            onActive: setActive,
            selected: current.to,
            favorites: favSet,
            onSelect: selectLang,
            onToggleFav: toggleFav,
            t
          })
        ]
      })
    ]
  })
}

function LangList({ listId, groups, active, onActive, selected, favorites, onSelect, onToggleFav, t }) {
  const rows = groups.flatMap(group => group.langs)
  const listRef = useRef(null)

  // Keep the active row in view as the user arrows through the list.
  useEffect(() => {
    const list = listRef.current
    const row = list && list.querySelector(`[data-row-index="${active}"]`)
    if (row && list) {
      const rowTop = row.offsetTop
      const rowBottom = rowTop + row.offsetHeight
      if (rowTop < list.scrollTop) list.scrollTop = rowTop
      else if (rowBottom > list.scrollTop + list.clientHeight) {
        list.scrollTop = rowBottom - list.clientHeight
      }
    }
  }, [active])

  if (rows.length === 0) {
    return jsx('div', {
      className: 'px-2 py-1.5 text-xs text-(--ui-text-tertiary)',
      children: t('noLanguagesFound')
    })
  }

  let index = 0
  return jsx('div', {
    id: listId,
    role: 'listbox',
    ref: listRef,
    className: 'max-h-72 overflow-y-auto p-1',
    children: groups.flatMap(group => [
      jsx('div', {
        className: 'px-2 py-1 text-xs text-(--ui-text-tertiary)',
        children: group.label
      }, `header-${group.label}`),
      ...group.langs.map(lang => {
        const i = index++
        return jsx(LangRow, {
          lang,
          index: i,
          selected: selected === lang.code,
          favorite: favorites.has(lang.code),
          active: i === active,
          onSelect,
          onToggleFav,
          onHover: () => { if (i !== active) onActive(i) },
          t
        }, lang.code)
      })
    ])
  })
}

function LangRow({ lang, index, selected, favorite, active, onSelect, onToggleFav, onHover, t }) {
  return jsxs('div', {
    role: 'option',
    'aria-selected': selected,
    'data-row-index': index,
    className: `flex w-full items-center gap-1 px-2 py-1.5 text-xs cursor-pointer ${
      active ? 'bg-(--ui-control-active-background)' : 'hover:bg-(--ui-control-active-background)'
    }`,
    onClick: () => onSelect(lang.code),
    onMouseEnter: onHover,
    children: [
      jsx('span', { className: 'flex-1', children: lang.label }),
      jsx('button', {
        type: 'button',
        className: 'shrink-0 p-0.5',
        onClick: event => {
          event.stopPropagation()
          onToggleFav(lang.code)
        },
        title: favorite ? t('removeFavorite') : t('addFavorite'),
        'aria-label': favorite ? t('removeFavorite') : t('addFavorite'),
        children: jsx(Codicon, {
          name: favorite ? 'star-full' : 'star-empty',
          size: '0.875rem'
        })
      }),
      selected && jsx('span', { className: 'text-(--ui-accent)', children: '✓' })
    ]
  })
}

// --------------------------------------------------------------------------- //
// Middleware — rewrite the outgoing draft through the translation cascade
// --------------------------------------------------------------------------- //

async function translateDraft(draft) {
  const text = (draft.text || '').trim()
  if (!settings.enabled || !text) return draft
  try {
    const result = await ctx.rest('/translate', {
      method: 'POST',
      body: { text: draft.text, to: settings.to },
      timeoutMs: 35000
    })
    if (result?.text && result.text !== draft.text) {
      rememberPair(result.text, draft.text)
      return { ...draft, text: result.text }
    }
  } catch (error) {
    // Fail-open: never eat the user's message — send it untranslated.
    // Surfaced in the desktop log: the toast alone is easy to miss.
    console.warn('[translate-guard] translate REST failed:', String(error?.message || error))
    ctx
      .rest('/log', {
        method: 'POST',
        body: { kind: 'client', message: `outgoing failed: ${String(error?.message || error)}` }
      })
      .catch(() => {})
    host.notify({
      kind: 'warning',
      message: `Перевод недоступен — сообщение отправлено без перевода (${String(error?.message || error)})`
    })
  }
  return draft
}

// --------------------------------------------------------------------------- //
// Edit-composer toggle — DOM injection (the edit composer exposes no slot).
// Injected next to its send button; click swaps the editor text between the
// stored original and the translated text that was actually sent.
// --------------------------------------------------------------------------- //

const BTN_ATTR = 'data-tg-translate-btn'

function setEditorText(editor, text) {
  editor.replaceChildren(document.createTextNode(text))
  editor.dispatchEvent(new InputEvent('input', { bubbles: true }))
}

function toggleOriginal(root) {
  const editor = root.querySelector('.ui-prompt-input__container div[contenteditable="true"]')
  if (!editor) return
  const current = editor.textContent || ''
  const pairs = ctx.storage.get(PAIRS_KEY, {})
  if (Object.prototype.hasOwnProperty.call(pairs, current)) {
    setEditorText(editor, pairs[current]) // translated → original
    return
  }
  const translated = Object.keys(pairs).find(key => pairs[key] === current)
  if (translated) {
    setEditorText(editor, translated) // original → translated
    return
  }
  host.notify({ kind: 'info', message: 'Для этого сообщения нет сохранённого перевода' })
}

function injectEditToggles() {
  document.querySelectorAll('[data-slot="aui_edit-composer-root"]').forEach(root => {
    if (root.querySelector(`[${BTN_ATTR}]`)) return
    const container = root.querySelector('.ui-prompt-input__container')
    // The send button owns `absolute right-2 bottom-2`; ours sits 24px left of it.
    const send = container && container.querySelector('button[class*="right-2"]')
    if (!container || !send) return

    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute(BTN_ATTR, '')
    button.title = 'Показать оригинал / перевод'
    button.setAttribute('aria-label', 'Показать оригинал / перевод')
    button.innerHTML = TRANSLATE_GLYPH
    button.style.cssText =
      'position:absolute;right:32px;bottom:8px;width:20px;height:20px;' +
      'display:inline-flex;align-items:center;justify-content:center;' +
      'border:0;padding:0;background:transparent;cursor:pointer;' +
      'color:var(--ui-text-tertiary);border-radius:4px'
    button.addEventListener('pointerdown', event => event.preventDefault()) // keep the edit alive (same guard as the send button)
    button.addEventListener('click', () => toggleOriginal(root))
    container.appendChild(button)
  })
}

function startEditToggle() {
  let queued = false
  const schedule = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      try {
        injectEditToggles()
      } catch {
        /* the edit composer may be tearing down — retry on the next mutation */
      }
    })
  }
  const observer = new MutationObserver(schedule)
  observer.observe(document.body, { childList: true, subtree: true })
  schedule()
  return () => {
    observer.disconnect()
    document.querySelectorAll(`[${BTN_ATTR}]`).forEach(node => node.remove())
  }
}

// --------------------------------------------------------------------------- //
// Incoming — per-message button + auto-translate for AGENT messages.
// The transcript exposes no plugin slot, so (same trick as the edit composer)
// this injects into the DOM: a hover button on every assistant-message root,
// and with auto on, a translation block under each settled non-Russian
// message. React never manages these nodes; a re-render that drops one is
// repaired by the observer from the storage cache.
// --------------------------------------------------------------------------- //

const IN_BTN_ATTR = 'data-tg-incoming-btn'
const IN_STYLE_ID = 'tg-incoming-style'
const IN_STORE_KEY = 'local.incoming'
const IN_STORE_MAX = 100
const SETTLE_MS = 1200

const reverted = new Set() // hashes the user toggled off this session
const settling = new WeakMap() // content el -> { len, on, lang, epoch, timer }
let incomingEpoch = 0 // bumped when auto flips on — re-arms settled timers

function hashText(text) {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return 'h' + (h >>> 0).toString(36)
}

function isMostlyRussian(text) {
  const letters = text.match(/[a-zA-Zа-яёА-ЯЁ]/g)
  if (!letters || letters.length < 8) return true // too little text to be worth a request
  const cyr = text.match(/[а-яёА-ЯЁ]/g)?.length ?? 0
  return cyr / letters.length > 0.35
}

/** Plain text of the message minus code cards / errors / status chips. */
function extractText(el) {
  const clone = el.cloneNode(true)
  clone
    .querySelectorAll(
      "[data-slot='code-card'], [data-slot='aui_error-card'], [data-slot='aui_assistant-message-stopped'], pre"
    )
    .forEach(node => node.remove())
  const blocks = Array.from(clone.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, th, td'))
    .map(node => (node.textContent || '').trim())
    .filter(Boolean)
  const text = (
    blocks.length
      ? blocks
      : Array.from(clone.children).map(node => (node.textContent || '').trim()).filter(Boolean)
  ).join('\n')
  return text || (clone.textContent || '').trim()
}

function translationBlockOf(el) {
  const next = el.nextElementSibling
  return next && next.classList && next.classList.contains('tg-translation') ? next : null
}

function rememberIncoming(entry) {
  const store = ctx.storage.get(IN_STORE_KEY, {})
  store[`${hashText(entry.original)}:${entry.to}`] = entry
  const keys = Object.keys(store)
  if (keys.length > IN_STORE_MAX) {
    for (const key of keys.slice(0, keys.length - IN_STORE_MAX)) delete store[key]
  }
  ctx.storage.set(IN_STORE_KEY, store)
}

function applyBlock(el, entry) {
  if (!el.isConnected) return
  const stale = translationBlockOf(el)
  if (stale) stale.remove()
  const block = document.createElement('div')
  block.className = 'tg-translation'
  const label = document.createElement('span')
  label.className = 'tg-translation-label'
  const engine = entry.engine && entry.engine !== 'cache' ? ` · ${entry.engine}` : ''
  label.textContent = `${ctx.i18n?.t ? ctx.i18n.t('translatedBy') : 'переведено'}${engine} → ${entry.to}`
  block.appendChild(label)
  block.appendChild(document.createTextNode(entry.translated))
  el.after(block)
}

function ensureIncomingStyle() {
  if (document.getElementById(IN_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = IN_STYLE_ID
  // Tailwind never scans desktop-plugins — plain CSS with theme vars only.
  style.textContent =
    '.tg-incoming-btn{position:absolute;top:4px;right:4px;width:22px;height:22px;opacity:0;' +
    'transition:opacity .15s ease;display:inline-flex;align-items:center;justify-content:center;' +
    'border:0;padding:0;background:transparent;cursor:pointer;color:var(--ui-text-tertiary);' +
    'border-radius:4px;z-index:5}' +
    '[data-slot="aui_assistant-message-root"]:hover .tg-incoming-btn{opacity:1}' +
    '.tg-translation{margin-top:2px;padding:6px 10px;border-left:2px solid var(--ui-stroke-secondary);' +
    'white-space:pre-wrap;color:var(--ui-text-secondary);font-size:.92em;line-height:1.45}' +
    '.tg-translation-label{display:block;font-size:.7rem;opacity:.6;margin-bottom:2px}'
  document.head.appendChild(style)
}

function toggleIncoming(root, el) {
  const block = translationBlockOf(el)
  if (block) {
    block.remove()
    reverted.add(hashText(extractText(el)))
    return
  }
  const text = extractText(el)
  if (!text) return
  const cached = ctx.storage.get(IN_STORE_KEY, {})[`${hashText(text)}:${settings.incomingTo}`]
  if (cached) {
    applyBlock(el, cached)
    return
  }
  queueIncoming(el, text)
}

function injectIncomingButton(root, el) {
  if (root.querySelector(`[${IN_BTN_ATTR}]`)) return
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative'
  const title = ctx.i18n?.t ? ctx.i18n.t('incomingBtn') : 'Перевести'
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute(IN_BTN_ATTR, '')
  button.className = 'tg-incoming-btn'
  button.title = title
  button.setAttribute('aria-label', title)
  button.innerHTML = TRANSLATE_GLYPH
  button.addEventListener('click', event => {
    event.preventDefault()
    event.stopPropagation()
    toggleIncoming(root, el)
  })
  root.appendChild(button)
}

const queue = []
let draining = false

function queueIncoming(el, text) {
  if (queue.some(item => item.el === el)) return
  queue.push({ el, text })
  void drainQueue()
}

async function drainQueue() {
  if (draining) return
  draining = true
  try {
    while (queue.length) {
      const item = queue.shift()
      // Fail-quiet on the auto path: breakers live on the settings page.
      if (!item.el.isConnected || translationBlockOf(item.el)) continue
      try {
        const res = await ctx.rest('/translate', {
          method: 'POST',
          body: { text: item.text, to: settings.incomingTo },
          timeoutMs: 35000
        })
        if (
          res?.text &&
          res.text.trim() !== item.text.trim() &&
          item.el.isConnected &&
          !translationBlockOf(item.el)
        ) {
          const entry = {
            original: item.text,
            translated: res.text,
            engine: res.engine,
            to: settings.incomingTo
          }
          rememberIncoming(entry)
          applyBlock(item.el, entry)
        }
      } catch (error) {
        console.warn('[translate-guard] incoming translation failed:', String(error?.message || error))
        ctx
          .rest('/log', {
            method: 'POST',
            body: { kind: 'client', message: `incoming failed: ${String(error?.message || error)}` }
          })
          .catch(() => {})
      }
    }
  } finally {
    draining = false
  }
}

/** Auto path: wait until the text stops changing (stream settled), then translate. */
function maybeAutoTranslate(root, el) {
  if (root.querySelector('[data-message-streaming="true"]')) return
  if (translationBlockOf(el)) return
  const len = (el.textContent || '').length
  const state = settling.get(el)
  if (
    state &&
    state.len === len &&
    state.on === settings.incoming &&
    state.lang === settings.incomingTo &&
    state.epoch === incomingEpoch
  )
    return
  if (state && state.timer) clearTimeout(state.timer)
  settling.set(el, {
    len,
    on: settings.incoming,
    lang: settings.incomingTo,
    epoch: incomingEpoch,
    timer: setTimeout(() => settleTranslate(el), SETTLE_MS)
  })
}

function settleTranslate(el) {
  if (!el.isConnected || !settings.incoming || translationBlockOf(el)) return
  const text = extractText(el)
  if (!text || isMostlyRussian(text)) return
  const cached = ctx.storage.get(IN_STORE_KEY, {})[`${hashText(text)}:${settings.incomingTo}`]
  if (cached) {
    if (!reverted.has(hashText(text))) applyBlock(el, cached)
    return
  }
  if (reverted.has(hashText(text))) return
  queueIncoming(el, text)
}

function scanIncoming() {
  ensureIncomingStyle()
  document.querySelectorAll('[data-slot="aui_assistant-message-content"]').forEach(el => {
    const root = el.closest('[data-slot="aui_assistant-message-root"]')
    if (!root) return
    injectIncomingButton(root, el)
    if (settings.incoming) maybeAutoTranslate(root, el)
  })
}

function startIncoming() {
  let queued = false
  const schedule = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      try {
        scanIncoming()
      } catch {
        /* transcript may be mid-teardown — retry on the next mutation */
      }
    })
  }
  const observer = new MutationObserver(schedule)
  observer.observe(document.body, { childList: true, subtree: true })
  schedule()
  return () => {
    observer.disconnect()
    document.querySelectorAll(`[${IN_BTN_ATTR}]`).forEach(node => node.remove())
    document.querySelectorAll('.tg-translation').forEach(node => node.remove())
    document.getElementById(IN_STYLE_ID)?.remove()
  }
}

// --------------------------------------------------------------------------- //
// Settings page (Settings ▸ Plugins ▸ Translate Guard)
// --------------------------------------------------------------------------- //

function SettingsPage() {
  const t = usePluginI18n(ID)
  const current = useSettings()
  const [engines, setEngines] = useState(null)
  const [error, setError] = useState(null)
  const [cacheState, setCacheState] = useState(null)
  const [logs, setLogs] = useState(null)
  const [logsError, setLogsError] = useState(null)

  const clearCache = () => {
    setCacheState(null)
    ctx
      .rest('/cache/clear', { method: 'POST' })
      .then(res => setCacheState({ text: `${t('cacheCleared')}: ${res?.cleared ?? 0}` }))
      .catch(err =>
        setCacheState({ error: true, text: `${t('cacheClearFailed')}: ${String(err?.message || err)}` })
      )
  }

  const refresh = () => {
    setError(null)
    ctx
      .rest('/engines')
      .then(data => setEngines(data || {}))
      .catch(err => setError(String(err?.message || err)))
  }

  useEffect(refresh, [])

  const refreshLogs = () => {
    setLogsError(null)
    ctx
      .rest('/logs')
      .then(data => setLogs((data && data.events) || []))
      .catch(err => setLogsError(String(err?.message || err)))
  }

  const clearLogs = () => {
    setLogs(null)
    ctx
      .rest('/logs/clear', { method: 'POST' })
      .then(() => setLogs([]))
      .catch(err => setLogsError(String(err?.message || err)))
  }

  useEffect(refreshLogs, [])

  return jsxs('div', {
    className: 'flex max-w-xl flex-col gap-4 p-1 text-sm',
    children: [
      jsx('div', {
        className: 'flex items-center justify-between gap-3',
        children: [
          jsx('div', {
            children: [
              jsx('div', { className: 'font-medium', children: t('autoTranslate') }),
              jsx('div', {
                className: 'text-xs text-(--ui-text-tertiary)',
                children: t('autoTranslateHint')
              })
            ]
          }),
          jsx(Switch, {
            checked: current.enabled,
            onCheckedChange: value => saveSettings({ enabled: value })
          })
        ]
      }),
      jsx('div', {
        className: 'flex items-center justify-between gap-3',
        children: [
          jsx('div', {
            children: [
              jsx('div', { className: 'font-medium', children: t('language') }),
              jsx('div', {
                className: 'text-xs text-(--ui-text-tertiary)',
                children: t('languageHint')
              })
            ]
          }),
          jsx(Select, {
            value: current.to,
            onValueChange: value => saveSettings({ to: value }),
            children: [
              jsx(SelectTrigger, {
                className: 'w-40',
                children: jsx(SelectValue, {})
              }),
              jsx(SelectContent, {
                children: LANGS.map(lang =>
                  jsx(
                    SelectItem,
                    { value: lang.code, children: lang.label },
                    lang.code
                  )
                )
              })
            ]
          })
        ]
      }),
      jsx('div', {
        className: 'flex items-center justify-between gap-3',
        children: [
          jsx('div', {
            children: [
              jsx('div', { className: 'font-medium', children: t('incomingAuto') }),
              jsx('div', {
                className: 'text-xs text-(--ui-text-tertiary)',
                children: t('incomingAutoHint')
              })
            ]
          }),
          jsx(Switch, {
            checked: current.incoming,
            onCheckedChange: value => saveSettings({ incoming: value })
          })
        ]
      }),
      jsx('div', {
        className: 'flex items-center justify-between gap-3',
        children: [
          jsx('div', {
            children: [
              jsx('div', { className: 'font-medium', children: t('incomingLanguage') }),
              jsx('div', {
                className: 'text-xs text-(--ui-text-tertiary)',
                children: t('incomingLanguageHint')
              })
            ]
          }),
          jsx(Select, {
            value: current.incomingTo,
            onValueChange: value => saveSettings({ incomingTo: value }),
            children: [
              jsx(SelectTrigger, {
                className: 'w-40',
                children: jsx(SelectValue, {})
              }),
              jsx(SelectContent, {
                children: LANGS.map(lang =>
                  jsx(
                    SelectItem,
                    { value: lang.code, children: lang.label },
                    `in-${lang.code}`
                  )
                )
              })
            ]
          })
        ]
      }),
      jsxs('div', {
        className: 'flex flex-col gap-1.5',
        children: [
          jsxs('div', {
            className: 'flex items-center justify-between',
            children: [
              jsx('div', { className: 'font-medium', children: t('engines') }),
              jsx('button', {
                type: 'button',
                className:
                  'rounded-md px-2 py-0.5 text-xs text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover)',
                onClick: refresh,
                children: t('refresh')
              })
            ]
          }),
          jsx('div', {
            className: 'text-xs text-(--ui-text-tertiary)',
            children: t('enginesHint')
          }),
          error &&
            jsx('div', { className: 'text-xs text-red-500', children: `${t('enginesError')}: ${error}` }),
          engines &&
            jsxs('div', {
              className: 'flex flex-col gap-1',
              children: [
                ...Object.entries(engines).map(([name, info]) =>
                  jsxs(
                    'div',
                    {
                      className: 'flex items-center justify-between rounded-md border border-(--ui-stroke-secondary) px-2 py-1',
                      children: [
                        jsx('span', { children: name }),
                        jsxs('span', {
                          className:
                            info.state === 'open'
                              ? 'text-xs text-amber-500'
                              : 'text-xs text-emerald-500',
                          children: [
                            info.state === 'open' ? t('engineOpen') : t('engineClosed'),
                            info.failures ? ` (${info.failures})` : ''
                          ]
                        })
                      ]
                    },
                    name
                  )
                ),
                !Object.keys(engines).length &&
                  jsx('div', {
                    className: 'text-xs text-(--ui-text-tertiary)',
                    children: t('enginesEmpty')
                  })
              ]
            })
        ]
      }),
      jsxs('div', {
        className: 'flex flex-col gap-1.5',
        children: [
          jsx('div', { className: 'font-medium', children: t('cache') }),
          jsx('div', {
            className: 'text-xs text-(--ui-text-tertiary)',
            children: t('cacheHint')
          }),
          jsxs('div', {
            className: 'flex items-center gap-2',
            children: [
              jsx('button', {
                type: 'button',
                className:
                  'rounded-md border border-(--ui-stroke-secondary) px-2 py-1 text-xs hover:bg-(--chrome-action-hover)',
                onClick: clearCache,
                children: t('clearCache')
              }),
              cacheState &&
                jsx('span', {
                  className: cacheState.error ? 'text-xs text-red-500' : 'text-xs text-emerald-500',
                  children: cacheState.text
                })
            ]
          })
        ]
      }),
      jsxs('div', {
        className: 'flex flex-col gap-1.5',
        children: [
          jsxs('div', {
            className: 'flex items-center justify-between',
            children: [
              jsx('div', { className: 'font-medium', children: t('logs') }),
              jsxs('div', {
                className: 'flex items-center gap-1',
                children: [
                  jsx('button', {
                    type: 'button',
                    className:
                      'rounded-md px-2 py-0.5 text-xs text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover)',
                    onClick: refreshLogs,
                    children: t('refresh')
                  }),
                  jsx('button', {
                    type: 'button',
                    className:
                      'rounded-md px-2 py-0.5 text-xs text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover)',
                    onClick: clearLogs,
                    children: t('clearLogs')
                  })
                ]
              })
            ]
          }),
          jsx('div', {
            className: 'text-xs text-(--ui-text-tertiary)',
            children: t('logsHint')
          }),
          logsError &&
            jsx('div', { className: 'text-xs text-red-500', children: `${t('logsFailed')}: ${logsError}` }),
          logs && !logs.length && jsx('div', { className: 'text-xs text-(--ui-text-tertiary)', children: t('logsEmpty') }),
          logs &&
            logs.length > 0 &&
            jsx('div', {
              className: 'flex flex-col gap-0.5',
              style: { maxHeight: '20rem', overflowY: 'auto' },
              children: logs.map((event, index) =>
                jsxs(
                  'div',
                  {
                    className:
                      'flex items-start gap-2 rounded-md border border-(--ui-stroke-secondary) px-2 py-1 text-xs',
                    children: [
                      jsx('span', {
                        className: 'shrink-0 opacity-60',
                        children: new Date((event.ts || 0) * 1000).toLocaleTimeString()
                      }),
                      jsx('span', {
                        className:
                          event.kind === 'error'
                            ? 'text-red-500'
                            : event.kind === 'engine'
                              ? 'text-amber-500'
                              : 'opacity-80',
                        children: event.message
                      }),
                      event.engine &&
                        jsx('span', { className: 'ml-auto shrink-0 opacity-60', children: event.engine })
                    ]
                  },
                  `${event.ts}-${index}`
                )
              )
            })
        ]
      })
    ]
  })
}

// --------------------------------------------------------------------------- //

export default {
  id: ID,
  name: 'Translate Guard',
  register(pluginCtx) {
    ctx = pluginCtx
    settings = { ...DEFAULTS, ...ctx.storage.get('local.settings', {}) }

    ctx.i18n.register({
      en: {
        menuTip: 'Translation settings',
        autoTranslate: 'Auto-translate outgoing messages',
        autoTranslateHint: 'Your message is translated before sending; the chat shows the translation.',
        language: 'Translate to',
        languageHint: 'Where your Russian messages are translated.',
        searchLanguage: 'Search languages…',
        noLanguagesFound: 'No languages found',
        favorites: 'Favorites',
        allLanguages: 'All languages',
        addFavorite: 'Add to favorites',
        removeFavorite: 'Remove from favorites',
        engines: 'Translation engines',
        enginesHint: 'Cascade: Google → Mozhi → SimplyTranslate → Lingva → MyMemory. A closed breaker means the engine recently failed and is being skipped.',
        engineOpen: 'failing',
        engineClosed: 'ok',
        enginesError: 'Cannot reach the backend',
        enginesEmpty: 'No engine data yet',
        refresh: 'Refresh',
        cache: 'Translation cache',
        cacheHint: 'Successful translations are cached for 7 days; clearing makes the next send ask the engines again.',
        clearCache: 'Clear cache',
        cacheCleared: 'Cache cleared',
        cacheClearFailed: 'Could not clear the cache',
        incomingBtn: 'Translate message',
        incomingAuto: 'Auto-translate agent messages',
        incomingAutoHint: 'Agent replies are translated and shown under the original; the button on a message toggles it manually.',
        incomingLanguage: 'Incoming target language',
        incomingLanguageHint: 'Language agent messages are translated to.',
        incomingAutoMenu: 'Auto-translate incoming',
        translatedBy: 'translated',
        logs: 'Journal',
        logsHint: 'Last 100 events: translations, engine failures, errors. Interface-side failures are posted here too.',
        clearLogs: 'Clear journal',
        logsEmpty: 'No events yet',
        logsFailed: 'Could not load the journal'
      },
      ru: {
        menuTip: 'Настройки перевода',
        autoTranslate: 'Автоперевод исходящих сообщений',
        autoTranslateHint: 'Сообщение переводится перед отправкой; в чате показывается перевод.',
        language: 'Переводить на',
        languageHint: 'Язык, на который переводятся ваши русские сообщения.',
        searchLanguage: 'Поиск языков…',
        noLanguagesFound: 'Языки не найдены',
        favorites: 'Избранные',
        allLanguages: 'Все языки',
        addFavorite: 'Добавить в избранное',
        removeFavorite: 'Убрать из избранного',
        engines: 'Движки перевода',
        enginesHint: 'Каскад: Google → Mozhi → SimplyTranslate → Lingva → MyMemory. «Проблема» — движок недавно отвалился и пока пропускается.',
        engineOpen: 'проблема',
        engineClosed: 'ок',
        enginesError: 'Бэкенд недоступен',
        enginesEmpty: 'Данных по движкам пока нет',
        refresh: 'Обновить',
        cache: 'Кэш переводов',
        cacheHint: 'Удачные переводы кэшируются на 7 дней; после очистки следующий запрос снова спросит движки.',
        clearCache: 'Очистить кэш',
        cacheCleared: 'Кэш очищен',
        cacheClearFailed: 'Не удалось очистить кэш',
        incomingBtn: 'Перевести сообщение',
        incomingAuto: 'Автоперевод сообщений агентов',
        incomingAutoHint: 'Ответы агентов переводятся и показываются под оригиналом; кнопка на сообщении переключает вручную.',
        incomingLanguage: 'Язык входящих',
        incomingLanguageHint: 'Язык, на который переводятся сообщения агентов.',
        incomingAutoMenu: 'Автоперевод входящих',
        translatedBy: 'переведено',
        logs: 'Журнал',
        logsHint: 'Последние 100 событий: переводы, сбои движков, ошибки. Сюда же попадают сбои интерфейса.',
        clearLogs: 'Очистить журнал',
        logsEmpty: 'Событий пока нет',
        logsFailed: 'Не удалось загрузить журнал'
      },
      zh: {
        menuTip: '翻译设置',
        autoTranslate: '自动翻译发送的消息',
        autoTranslateHint: '消息在发送前会先翻译；对话中显示的是译文。',
        language: '翻译为',
        languageHint: '你的俄语消息会被翻译成的语言。',
        searchLanguage: '搜索语言…',
        noLanguagesFound: '未找到语言',
        favorites: '收藏',
        allLanguages: '所有语言',
        addFavorite: '添加到收藏',
        removeFavorite: '从收藏中移除',
        engines: '翻译引擎',
        enginesHint: '级联顺序：Google → Mozhi → SimplyTranslate → Lingva → MyMemory。某项显示「异常」表示该引擎最近失败，暂时被跳过。',
        engineOpen: '异常',
        engineClosed: '正常',
        enginesError: '无法连接后端',
        enginesEmpty: '暂无引擎数据',
        refresh: '刷新',
        cache: '翻译缓存',
        cacheHint: '成功的翻译会缓存 7 天；清除后下一次发送会重新请求引擎。',
        clearCache: '清除缓存',
        cacheCleared: '缓存已清除',
        cacheClearFailed: '清除缓存失败',
        incomingBtn: '翻译消息',
        incomingAuto: '自动翻译智能体消息',
        incomingAutoHint: '智能体的回复会自动翻译并显示在原文下方；消息上的按钮可手动切换。',
        incomingLanguage: '接收译文语言',
        incomingLanguageHint: '智能体消息翻译成的语言。',
        incomingAutoMenu: '自动翻译接收消息',
        translatedBy: '已翻译',
        logs: '日志',
        logsHint: '最近 100 条事件：翻译、引擎故障、错误。界面侧的失败也会记录在这里。',
        clearLogs: '清空日志',
        logsEmpty: '暂无事件',
        logsFailed: '无法加载日志'
      }
    })

    ctx.register({
      id: 'menu',
      area: COMPOSER_AREAS.actions,
      order: 50,
      render: () => jsx(TranslateMenu, {})
    })

    ctx.register({
      id: 'middleware',
      area: COMPOSER_AREAS.middleware,
      data: { handler: translateDraft }
    })

    ctx.registerSettingsPage?.({
      id: 'main',
      title: 'Translate Guard',
      icon: 'globe',
      render: () => jsx(SettingsPage, {})
    })

    ctx.onDispose(startEditToggle())
    ctx.onDispose(startIncoming())
  }
}
