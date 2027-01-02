import { getSkinMakerUi } from '../data/skin-maker-ui'
import { getSkinStoreUi } from '../data/skin-store-ui'
import { getSkinEditorUi } from '../data/skin-editor-ui'
import { getSkinRemixUi } from '../data/skin-remix-ui'
import { getSkinUploadUi } from '../data/skin-upload-ui'
import { initSkinEditor } from './skin-editor'
import { equalPixels, SkinHistory, type SkinSnapshot } from '../lib/skin-editor'
import { isLocale } from '../i18n/config'
import {
  decodePixels,
  encodePixels,
  validateSkin,
  type Model,
  type SkinRequest,
  type CreateRequest,
} from '../lib/skin-maker'
import { readSkinPng, skinPngUrl } from '../lib/skin-png'
import { EXAMPLE_SKIN_URL, insertPromptExample } from '../lib/skin-prompt'
import type { SkinViewer } from 'skinview3d'
import { STORE_ID } from '../lib/skin-store'
import { skinDrafts, type DraftStorage } from '../lib/skin-draft'
import {
  isMostlyVisible,
  isNear,
  isStacked,
  revealDelta,
} from '../lib/skin-scroll'

type Turnstile = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string
      action: string
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
    },
  ) => string
  reset: (id: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

export function initSkinMaker(root: HTMLElement) {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload()
  })
  const locale = root.dataset.locale
  if (!isLocale(locale)) return
  const c = getSkinMakerUi(locale)
  const store = getSkinStoreUi(locale)
  const editCopy = getSkinEditorUi(locale)
  const remixCopy = getSkinRemixUi(locale)
  const uploadCopy = getSkinUploadUi(locale)
  const el = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!
  const form = el<HTMLFormElement>('[data-form]')
  const inputs = el<HTMLFieldSetElement>('[data-inputs]')
  const modelSelect = el<HTMLSelectElement>('[name=model]')
  const uploadInputs = el<HTMLFieldSetElement>('[data-upload-inputs]')
  const sourceInputs = el<HTMLFieldSetElement>('[data-source-inputs]')
  const createPanel = el('[data-create-panel]')
  const uploadPanel = el('[data-upload-panel]')
  const uploadSource = el<HTMLInputElement>('[name=source][value=upload]')
  const uploadStatus = el('[data-upload-status]')
  const atlas = el<HTMLCanvasElement>('[data-atlas]')
  const download = el<HTMLAnchorElement>('[data-download]')
  const generate = el<HTMLButtonElement>('[data-generate]')
  const status = el('[data-status]')
  const loading = el('.loading')
  const editForm = el<HTMLFormElement>('[data-edit-form]')
  const editStatus = el('[data-edit-status]')
  const aiEdit = el<HTMLButtonElement>('[data-ai-edit]')
  const history = new SkinHistory()
  let pixelEditor: ReturnType<typeof initSkinEditor> | undefined
  let activeMode: SkinRequest['mode'] = 'create'
  let manuallyEdited = false,
    publishedTicket: string | undefined
  const activeStatus = () => (activeMode === 'edit' ? editStatus : status)
  let generationStarted: number | undefined
  let loadingTimer: ReturnType<typeof setInterval> | undefined
  const updateLoadingTime = () => {
    if (generationStarted === undefined) return
    const seconds = Math.floor((performance.now() - generationStarted) / 1000)
    const elapsed = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
    root.querySelectorAll('[data-elapsed]').forEach((element) => {
      element.textContent = elapsed
    })
    if (
      seconds >= 60 &&
      activeStatus().textContent ===
        (activeMode === 'edit' ? editCopy.busy : c.busy)
    ) {
      activeStatus().textContent = c.waiting
      el('[data-loading-message]').textContent = c.waiting
    }
  }
  const stopLoading = () => {
    clearInterval(loadingTimer)
    loadingTimer = undefined
    generationStarted = undefined
    loading.hidden = true
    el('[data-elapsed-row]').hidden = true
    el('[data-button-spinner]').hidden = true
    el('[data-edit-spinner]').hidden = true
    el('[data-edit-elapsed-row]').hidden = true
    el('[data-generate-label]').textContent = c.generate
    el('[data-edit-label]').textContent = editCopy.edit
    generate.removeAttribute('data-loading')
    el('[data-stage]').removeAttribute('aria-busy')
    updateStageNotes()
  }
  let current: Uint8Array | undefined
  let uploaded = false
  let storeTicket: string | undefined, removeTicket: string | undefined
  let remix: { sourceId: string; name: string; ticket: string } | undefined
  let publishedPixels: Uint8Array | undefined
  let importing: AbortController | undefined
  let remixAttempt:
    { ticket: string; pixels: Uint8Array; name: string } | undefined
  const publishForm = el<HTMLFormElement>('[data-publish-form]')
  const publishStatus = el('[data-publish-status]')
  const unpublish = el<HTMLButtonElement>('[data-unpublish]')
  let reference: CreateRequest['reference']
  let skinModel: Model = 'classic'
  let viewer: SkinViewer | undefined
  // Preloaded so that showing it is synchronous and cannot overwrite a skin.
  let example: HTMLImageElement | undefined
  let enabled = false,
    busy = false,
    token = '',
    editToken = '',
    widget: string | undefined,
    editWidget: string | undefined,
    siteKey = '',
    disposed = false
  const model = () => modelSelect.value as Model
  let storage: DraftStorage | undefined
  try {
    storage = window.localStorage
  } catch {
    // Blocked storage: everything except autosave keeps working.
  }
  const drafts = skinDrafts(storage)
  const draftStatus = el('[data-draft-status]')
  const showDraftStatus = (text: string) => {
    // Rewriting the same text would be announced again by screen readers.
    if (draftStatus.textContent !== text) draftStatus.textContent = text
  }
  const saveDraft = () => {
    if (!current || disposed) return
    const result = drafts.save({
      model: skinModel,
      pixels: current,
      uploaded,
      manuallyEdited,
      storeTicket: storeTicket === publishedTicket ? undefined : storeTicket,
      remix: remix && {
        sourceId: remix.sourceId,
        name: remix.name,
        published: !!publishedPixels && equalPixels(current, publishedPixels),
      },
    })
    if (result !== 'unchanged')
      showDraftStatus(result === 'saved' ? c.draftSaved : c.draftFailed)
  }
  const isUploadMode = () => uploadSource.checked
  const sync = () => {
    const uploading = isUploadMode()
    createPanel.hidden = uploading
    uploadPanel.hidden = !uploading
    sourceInputs.disabled = busy
    generate.disabled = uploading || !enabled || busy || !token
    aiEdit.disabled = !enabled || busy || !editToken || !current
    inputs.disabled = busy || uploading
    uploadInputs.disabled = busy || !uploading
    modelSelect.disabled = busy
    el<HTMLButtonElement>('[data-clear]').disabled = busy
    el<HTMLButtonElement>('[data-publish]').disabled = busy
    unpublish.disabled = busy
    el<HTMLButtonElement>('[data-remix-retry]').disabled = busy
    publishForm.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
      input.disabled = busy
    })
    pixelEditor?.sync(busy, history.canUndo, history.canRedo)
  }
  const updateStageNotes = () => {
    const idle = !current && generationStarted === undefined
    const showingExample = idle && !!viewer && !!example
    el('[data-example-note]').hidden = !showingExample
    el('[data-empty]').hidden = !idle || showingExample
  }
  const renderStage = () => {
    if (current)
      viewer?.loadSkin(atlas, {
        model: skinModel === 'classic' ? 'default' : 'slim',
      })
    else if (example) viewer?.loadSkin(example, { model: 'default' })
    else viewer?.loadSkin(null)
    updateStageNotes()
  }
  const render = () => {
    const ctx = atlas.getContext('2d')!
    ctx.clearRect(0, 0, 64, 64)
    if (current) {
      ctx.putImageData(
        new ImageData(new Uint8ClampedArray(current), 64, 64),
        0,
        0,
      )
      download.href = skinPngUrl(current)
      download.download = `minecraft-${skinModel}.png`
      download.setAttribute('aria-disabled', 'false')
    } else {
      download.removeAttribute('href')
      download.setAttribute('aria-disabled', 'true')
    }
    renderStage()
    el('[data-open-editor]').hidden = !current
    const alreadyPublished = remix
      ? !!current && !!publishedPixels && equalPixels(current, publishedPixels)
      : storeTicket === publishedTicket
    publishForm.hidden =
      !current || (!storeTicket && !remix) || alreadyPublished
    el('[data-publication]').hidden =
      !current ||
      (!storeTicket && !remix && !removeTicket && !publishStatus.textContent)
    el('[data-manual-publish]').hidden = !current || !manuallyEdited || !!remix
    el('[data-manual-publish]').textContent = uploaded
      ? uploadCopy.downloadHint
      : editCopy.manualPublish
    el('[data-publish]').textContent = remix ? remixCopy.publish : store.publish
    el('[data-publish-hint]').textContent = remix
      ? remixCopy.publishHint
      : store.hint
    pixelEditor?.render()
    ensureEditWidget()
    sync()
    saveDraft()
  }
  const restore = (state: SkinSnapshot | undefined) => {
    if (busy || !state) return
    current = state.pixels
    storeTicket = state.storeTicket
    manuallyEdited = !!state.manuallyEdited
    publishStatus.textContent = ''
    editStatus.textContent = ''
    render()
  }
  pixelEditor = initSkinEditor(root, locale, {
    skin: () => (current ? { pixels: current, model: skinModel } : undefined),
    change: (pixels) => {
      if (busy || !current || equalPixels(current, pixels)) return
      validateSkin(pixels, skinModel)
      current = pixels
      storeTicket = undefined
      manuallyEdited = true
      history.push({ pixels, manuallyEdited })
      publishStatus.textContent = ''
      editStatus.textContent = ''
      render()
    },
    undo: () => {
      if (!busy) restore(history.move(-1))
    },
    redo: () => {
      if (!busy) restore(history.move(1))
    },
  })
  function ensureEditWidget() {
    if (!enabled || !current || editWidget || !window.turnstile || disposed)
      return
    editWidget = window.turnstile.render(el('[data-edit-turnstile]'), {
      sitekey: siteKey,
      action: 'skin-maker',
      callback: (value) => {
        editToken = value
        sync()
      },
      'expired-callback': () => {
        editToken = ''
        sync()
      },
      'error-callback': () => {
        editToken = ''
        editStatus.textContent = c.verify
        sync()
      },
    })
  }
  void (async () => {
    try {
      const { SkinViewer } = await import('skinview3d')
      if (disposed) return
      const stage = el('[data-stage]')
      viewer = new SkinViewer({
        canvas: el<HTMLCanvasElement>('[data-viewer]'),
        width: stage.clientWidth,
        height: stage.clientHeight,
        pixelRatio: Math.min(devicePixelRatio, 2),
      })
      viewer.controls.enablePan = false
      viewer.zoom = 0.82
      render()
    } catch {
      el('[data-webgl]').hidden = false
      return
    }
    try {
      const image = new Image()
      image.src = EXAMPLE_SKIN_URL
      await image.decode()
      if (disposed) return
      example = image
      renderStage()
    } catch {
      // The empty-state text stays when the example cannot be loaded.
    }
  })()
  const clearRemix = () => {
    remix = undefined
    remixAttempt = undefined
    publishedPixels = undefined
    el('[data-remix]').hidden = true
    const url = new URL(window.location.href)
    url.searchParams.delete('clone')
    window.history.replaceState(window.history.state, '', url)
  }
  const fetchCopy = async (id: string, signal?: AbortSignal) => {
    if (!STORE_ID.test(id)) throw new Error('copy')
    const response = await fetch('/api/skin-store?action=clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
        : AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error('copy')
    const data = await response.json()
    if (
      data.sourceId !== id ||
      !['classic', 'slim'].includes(data.model) ||
      typeof data.name !== 'string' ||
      !data.name.length ||
      data.name.length > 40 ||
      /[\p{Cc}\p{Cf}]/u.test(data.name) ||
      typeof data.ticket !== 'string' ||
      !data.ticket.length ||
      data.ticket.length > 2048 ||
      typeof data.pixels !== 'string'
    )
      throw new Error('copy')
    const pixels = decodePixels(data.pixels, 64, 64)
    validateSkin(pixels, data.model)
    return {
      sourceId: id,
      model: data.model as Model,
      name: data.name as string,
      ticket: data.ticket as string,
      pixels,
    }
  }
  const showRemixSource = (name: string) => {
    // Keep whole Unicode characters within the name's 40-code-unit limit.
    let copyName = ''
    for (const character of name) {
      if (copyName.length + character.length + remixCopy.suffix.length > 40)
        break
      copyName += character
    }
    el<HTMLInputElement>('[name=skin-name]').value = copyName + remixCopy.suffix
    el('[data-remix-name]').textContent = name
    el('[data-remix-source]').hidden = false
  }
  const savedDraft = drafts.load()
  const restoreDraft = () => {
    if (!savedDraft) return
    const { pixels, remix: source } = savedDraft
    current = pixels
    skinModel = savedDraft.model
    modelSelect.value = savedDraft.model
    uploaded = savedDraft.uploaded
    manuallyEdited = savedDraft.manuallyEdited
    storeTicket = savedDraft.storeTicket
    if (source) {
      // No ticket is kept; publishing fetches a fresh one.
      remix = { sourceId: source.sourceId, name: source.name, ticket: '' }
      publishedPixels = source.published ? new Uint8Array(pixels) : undefined
      el('[data-remix]').hidden = false
      showRemixSource(source.name)
    }
    history.reset({ pixels, storeTicket, manuallyEdited })
    pixelEditor?.reset()
    render()
    showDraftStatus(c.draftRestored)
  }
  const cloneId = new URL(window.location.href).searchParams.get('clone')
  const loadCopy = async () => {
    if (!cloneId || busy || disposed) return
    const controller = new AbortController()
    importing = controller
    busy = true
    el('[data-remix]').hidden = false
    el('[data-remix-source]').hidden = true
    el('[data-remix-status]').textContent = remixCopy.loading
    el('[data-remix-retry]').hidden = true
    el('#skin-copy-title').focus()
    el('[data-remix]').scrollIntoView({ block: 'start' })
    sync()
    try {
      const data = await fetchCopy(cloneId, controller.signal)
      if (disposed || controller.signal.aborted) return
      current = data.pixels
      uploaded = false
      uploadStatus.textContent = ''
      skinModel = data.model
      modelSelect.value = data.model
      storeTicket = undefined
      removeTicket = undefined
      publishedTicket = undefined
      publishedPixels = undefined
      manuallyEdited = false
      remix = {
        sourceId: data.sourceId,
        name: data.name,
        ticket: data.ticket,
      }
      remixAttempt = undefined
      history.reset({ pixels: current })
      pixelEditor?.reset()
      editForm.reset()
      publishForm.reset()
      showRemixSource(data.name)
      el('[data-remix-status]').textContent = remixCopy.hint
      render()
      el('[data-remix]').scrollIntoView({ block: 'start' })
    } catch {
      if (!disposed && !controller.signal.aborted) {
        el('[data-remix-status]').textContent = remixCopy.error
        el('[data-remix-retry]').hidden = false
        // Keep the saved work when the copy cannot be loaded.
        if (!current) restoreDraft()
      }
    } finally {
      if (!disposed) {
        busy = false
        importing = undefined
        sync()
      }
    }
  }
  el('[data-remix-retry]').addEventListener('click', () => {
    void loadCopy()
  })
  const resize = new ResizeObserver(() => {
    if (viewer) {
      viewer.width = el('[data-stage]').clientWidth
      viewer.height = el('[data-stage]').clientHeight
    }
  })
  resize.observe(el('[data-stage]'))
  root.querySelectorAll<HTMLButtonElement>('[data-angle]').forEach((button) =>
    button.addEventListener('click', () => {
      if (!viewer) return
      viewer.autoRotate = false
      el<HTMLInputElement>('[data-rotate]').checked = false
      viewer.playerObject.rotation.y = 0
      const positions: Record<string, [number, number, number]> = {
        front: [0, 0, 65],
        back: [0, 0, -65],
        right: [-65, 0, 0],
        left: [65, 0, 0],
      }
      viewer.camera.position.set(...positions[button.dataset.angle!])
      viewer.controls.update()
    }),
  )
  el<HTMLInputElement>('[data-rotate]').addEventListener('change', (e) => {
    if (viewer) viewer.autoRotate = (e.target as HTMLInputElement).checked
  })
  el<HTMLInputElement>('[data-outer]').addEventListener('change', (e) =>
    viewer?.playerObject.skin.setOuterLayerVisible(
      (e.target as HTMLInputElement).checked,
    ),
  )
  form.querySelectorAll<HTMLInputElement>('[name=source]').forEach((input) => {
    input.addEventListener('change', sync)
  })
  sync()
  el<HTMLInputElement>('[data-skin-upload]').addEventListener(
    'change',
    async (event) => {
      const input = event.target as HTMLInputElement
      const file = input.files?.[0]
      if (!file || busy || disposed || !isUploadMode()) return
      const nextModel = model()
      busy = true
      uploadStatus.textContent = uploadCopy.loading
      sync()
      try {
        if (file.size > 1_000_000) throw new Error('file')
        const pixels = readSkinPng(
          new Uint8Array(await file.arrayBuffer()),
          nextModel,
        )
        if (disposed) return
        current = pixels
        skinModel = nextModel
        modelSelect.value = nextModel
        uploaded = true
        storeTicket = undefined
        removeTicket = undefined
        publishedTicket = undefined
        clearRemix()
        manuallyEdited = false
        history.reset({ pixels })
        pixelEditor?.reset()
        editForm.reset()
        editStatus.textContent = ''
        publishForm.reset()
        publishStatus.textContent = ''
        unpublish.hidden = true
        el('[data-published-link]').hidden = true
        render()
        uploadStatus.textContent = uploadCopy.ready
        el('#skin-editor-title').focus()
        el('[data-pixel-editor]').scrollIntoView({ block: 'start' })
      } catch {
        if (!disposed) uploadStatus.textContent = uploadCopy.error
      } finally {
        input.value = ''
        busy = false
        if (!disposed) sync()
      }
    },
  )
  el<HTMLInputElement>('[name=reference]').addEventListener(
    'change',
    async (e) => {
      const input = e.target as HTMLInputElement,
        file = input.files?.[0]
      if (!file) return
      busy = true
      sync()
      try {
        if (
          file.size > 5_000_000 ||
          !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
        )
          throw new Error('file')
        const bitmap = await createImageBitmap(file)
        try {
          if (bitmap.width * bitmap.height > 40_000_000)
            throw new Error('dimensions')
          const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height))
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(bitmap.width * scale))
          canvas.height = Math.max(1, Math.round(bitmap.height * scale))
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
          reference = {
            width: canvas.width,
            height: canvas.height,
            pixels: encodePixels(
              ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            ),
          }
          el<HTMLImageElement>('[data-reference-image]').src =
            canvas.toDataURL('image/png')
          el('[data-reference]').hidden = false
        } finally {
          bitmap.close()
        }
      } catch {
        status.textContent = c.invalid
      } finally {
        input.value = ''
        busy = false
        sync()
      }
    },
  )
  const removeReference = () => {
    reference = undefined
    el('[data-reference]').hidden = true
    el<HTMLImageElement>('[data-reference-image]').removeAttribute('src')
  }
  el('[data-remove]').addEventListener('click', removeReference)
  const prompt = el<HTMLTextAreaElement>('[name=prompt]')
  root
    .querySelectorAll<HTMLButtonElement>('[data-prompt-example]')
    .forEach((button) =>
      button.addEventListener('click', () => {
        const next = insertPromptExample(
          prompt.value,
          c.promptExamples[Number(button.dataset.promptExample)],
          c.promptExamples,
        )
        if (next === undefined) return
        prompt.value = next
        prompt.dispatchEvent(new Event('input', { bubbles: true }))
        prompt.focus()
      }),
    )
  el('[data-clear]').addEventListener('click', () => {
    if (busy) return
    current = undefined
    uploaded = false
    uploadStatus.textContent = ''
    storeTicket = undefined
    removeTicket = undefined
    publishedTicket = undefined
    clearRemix()
    manuallyEdited = false
    history.reset()
    pixelEditor?.reset()
    editForm.reset()
    editStatus.textContent = ''
    if (editWidget) window.turnstile?.remove(editWidget)
    editWidget = undefined
    editToken = ''
    publishForm.hidden = true
    publishForm.reset()
    publishStatus.textContent = ''
    unpublish.hidden = true
    el('[data-published-link]').hidden = true
    removeReference()
    form.reset()
    skinModel = model()
    if (viewer) {
      viewer.autoRotate = false
      viewer.playerObject.skin.setOuterLayerVisible(true)
    }
    el<HTMLInputElement>('[data-rotate]').checked = false
    el<HTMLInputElement>('[data-outer]').checked = true
    render()
    drafts.clear()
    showDraftStatus('')
    status.textContent = enabled ? c.ready : c.disabled
  })
  // In the one-column layout the progress is below the button, off screen.
  const followResult = () => {
    const result = el('.result')
    const headerBottom = () =>
      document.querySelector('[data-header]')?.getBoundingClientRect().bottom ??
      0
    const scroll = (top: number) =>
      window.scrollBy({
        top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    const view = { top: headerBottom(), bottom: window.innerHeight }
    if (
      !isStacked(
        form.getBoundingClientRect(),
        result.getBoundingClientRect(),
      ) ||
      isMostlyVisible(el('[data-stage]').getBoundingClientRect(), view)
    )
      return
    // The offset from the sticky header at which the result comes to rest.
    const gap = 12
    const near = () =>
      isNear(
        result.getBoundingClientRect().top,
        headerBottom() + gap,
        window.innerHeight,
      )
    let arrived = false,
      touched = false
    const listeners = new AbortController()
    const options = { passive: true, signal: listeners.signal }
    window.addEventListener('scroll', () => (arrived ||= near()), options)
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
      window.addEventListener(type, () => (touched = true), options)
    scroll(result.getBoundingClientRect().top - view.top - gap)
    return {
      // Call before the layout changes. A fast failure can arrive while the
      // smooth scroll is still running, so then only user input counts.
      stayed: () => (arrived ? near() : !touched),
      // Keeps clear of the floating widget at the bottom right.
      revealError: () =>
        scroll(
          revealDelta(
            {
              top: generate.getBoundingClientRect().top,
              bottom: status.getBoundingClientRect().bottom,
            },
            {
              top: headerBottom() + gap,
              bottom: window.innerHeight - 100,
            },
          ),
        ),
      stop: () => listeners.abort(),
    }
  }
  const requestSkin = async (input: SkinRequest) => {
    activeMode = input.mode
    const message = activeStatus()
    busy = true
    sync()
    message.textContent = activeMode === 'edit' ? editCopy.busy : c.busy
    generationStarted = performance.now()
    loading.hidden = false
    updateStageNotes()
    el('[data-elapsed-row]').hidden = false
    el('[data-button-spinner]').hidden = activeMode === 'edit'
    el('[data-edit-spinner]').hidden = activeMode === 'create'
    el('[data-edit-elapsed-row]').hidden = activeMode === 'create'
    el(
      activeMode === 'edit' ? '[data-edit-label]' : '[data-generate-label]',
    ).textContent = activeMode === 'edit' ? editCopy.editing : c.generating
    el('[data-loading-title]').textContent =
      activeMode === 'edit' ? editCopy.editing : c.generating
    el('[data-loading-message]').textContent = message.textContent
    if (activeMode === 'create') generate.setAttribute('data-loading', '')
    el('[data-stage]').setAttribute('aria-busy', 'true')
    updateLoadingTime()
    loadingTimer = setInterval(updateLoadingTime, 1000)
    const follow = input.mode === 'create' ? followResult() : undefined
    let returnToError = false
    let requestId: string | null = null
    try {
      const response = await fetch('/api/skin-maker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(270_000),
      })
      const result = await response.json().catch(() => null)
      if (disposed) return
      requestId =
        typeof result?.requestId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
          result.requestId,
        )
          ? result.requestId
          : null
      if (!response.ok) {
        returnToError = !!follow?.stayed()
        message.textContent =
          response.status === 429
            ? c.limit
            : response.status === 403
              ? c.verify
              : response.status === 503
                ? c.disabled
                : c.error
        if (response.status === 502 && result?.refunded === true)
          message.textContent +=
            (message.textContent?.endsWith('。') ? '' : ' ') + c.refunded
        if (requestId) message.textContent += ` (${c.requestId}: ${requestId})`
        return
      }
      const pixels = decodePixels(result.pixels, 64, 64)
      if (result.model !== input.model) throw new Error('model')
      validateSkin(pixels, input.model)
      current = pixels
      skinModel = input.model
      storeTicket =
        typeof result.storeTicket === 'string' ? result.storeTicket : undefined
      if (input.mode === 'create') {
        uploaded = false
        uploadStatus.textContent = ''
        clearRemix()
        removeTicket = undefined
        publishedTicket = undefined
        manuallyEdited = false
        history.reset({ pixels, storeTicket })
        pixelEditor?.reset()
        editStatus.textContent = ''
        publishForm.reset()
        unpublish.hidden = true
        el('[data-published-link]').hidden = true
      } else history.push({ pixels, storeTicket, manuallyEdited })
      publishStatus.textContent = ''
      render()
      message.textContent =
        input.mode === 'create'
          ? c.ready
          : result.changed === 0
            ? editCopy.noChanges
            : `${editCopy.edited}: ${result.changed}`
    } catch {
      returnToError = !disposed && !!follow?.stayed()
      message.textContent = c.error
      if (requestId) message.textContent += ` (${c.requestId}: ${requestId})`
    } finally {
      busy = false
      stopLoading()
      if (input.mode === 'edit') {
        editToken = ''
        if (editWidget) window.turnstile?.reset(editWidget)
      } else {
        token = ''
        if (widget) window.turnstile?.reset(widget)
      }
      sync()
      if (returnToError) follow?.revealError()
      follow?.stop()
    }
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (isUploadMode() || busy || !enabled || !token || !form.reportValidity())
      return
    const data = new FormData(form)
    if (data.get('consent') !== 'on') return
    await requestSkin({
      mode: 'create',
      model: model(),
      prompt: String(data.get('prompt')),
      token,
      consent: true,
      reference,
    })
  })
  editForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (
      busy ||
      !enabled ||
      !editToken ||
      !current ||
      !pixelEditor ||
      !editForm.reportValidity()
    )
      return
    const data = new FormData(editForm)
    if (data.get('edit-consent') !== 'on') return
    await requestSkin({
      mode: 'edit',
      model: skinModel,
      prompt: String(data.get('edit-prompt')),
      token: editToken,
      consent: true,
      current: encodePixels(current),
      selection: pixelEditor.selection(),
      ...(storeTicket ? { storeTicket } : {}),
    })
  })
  publishForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (
      busy ||
      !current ||
      (!storeTicket && !remix) ||
      !publishForm.reportValidity()
    )
      return
    const data = new FormData(publishForm)
    busy = true
    sync()
    publishStatus.textContent = store.publishing
    try {
      const name = String(data.get('skin-name')).trim()
      if (
        remix &&
        (!remix.ticket ||
          remix.ticket === publishedTicket ||
          (remixAttempt?.ticket === remix.ticket &&
            (!equalPixels(current, remixAttempt.pixels) ||
              remixAttempt.name !== name)))
      ) {
        // Further edits become another work; published pixels never change.
        const fresh = await fetchCopy(remix.sourceId)
        if (disposed) return
        if (fresh.model !== skinModel) throw new Error('copy')
        remix.ticket = fresh.ticket
      }
      const ticket = remix?.ticket ?? storeTicket!
      if (remix)
        remixAttempt = { ticket, pixels: new Uint8Array(current), name }
      const response = await fetch(
        remix ? '/api/skin-store?action=remix' : '/api/skin-store',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            model: skinModel,
            pixels: encodePixels(current),
            ticket,
            consent: data.get('public-consent') === 'on',
          }),
          signal: AbortSignal.timeout(20000),
        },
      )
      const result = await response.json()
      if (disposed) return
      if (remix && response.status === 429) {
        publishStatus.textContent = remixCopy.rateLimit
        return
      }
      if (!response.ok || typeof result.removeTicket !== 'string')
        throw new Error('publish')
      removeTicket = result.removeTicket
      publishedTicket = ticket
      publishedPixels = new Uint8Array(current)
      publishForm.hidden = true
      unpublish.hidden = false
      el('[data-published-link]').hidden = false
      publishStatus.textContent = remix ? remixCopy.published : store.published
    } catch {
      publishStatus.textContent = remix
        ? remixCopy.publishError
        : store.publishError
    } finally {
      busy = false
      if (!disposed) render()
    }
  })
  unpublish.addEventListener('click', async () => {
    if (busy || !removeTicket) return
    busy = true
    sync()
    try {
      const response = await fetch('/api/skin-store', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket: removeTicket }),
        signal: AbortSignal.timeout(20000),
      })
      if (!response.ok) throw new Error('remove')
      if (publishedTicket) {
        history.invalidateTicket(publishedTicket)
        if (storeTicket === publishedTicket) storeTicket = undefined
      }
      publishedTicket = undefined
      publishedPixels = undefined
      if (remix) remix.ticket = ''
      removeTicket = undefined
      unpublish.hidden = true
      el('[data-published-link]').hidden = true
      publishStatus.textContent = store.removed
      render()
    } catch {
      publishStatus.textContent = store.publishError
    } finally {
      busy = false
      sync()
    }
  })
  void (async () => {
    try {
      const response = await fetch('/api/skin-maker', { cache: 'no-store' })
      if (!response.ok) return
      const config = await response.json()
      if (!config.enabled || !config.siteKey || disposed) return
      const script = document.createElement('script')
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      await new Promise<void>((resolve, reject) => {
        script.onload = () => resolve()
        script.onerror = reject
        document.head.append(script)
      })
      if (disposed || !window.turnstile) return
      enabled = true
      siteKey = config.siteKey
      widget = window.turnstile.render(el('[data-turnstile]'), {
        sitekey: config.siteKey,
        action: 'skin-maker',
        callback: (value) => {
          token = value
          sync()
        },
        'expired-callback': () => {
          token = ''
          sync()
        },
        'error-callback': () => {
          token = ''
          status.textContent = c.verify
          sync()
        },
      })
      status.textContent = c.ready
      ensureEditWidget()
      sync()
    } catch {
      status.textContent = c.disabled
    }
  })()
  window.addEventListener(
    'pagehide',
    () => {
      disposed = true
      importing?.abort()
      stopLoading()
      resize.disconnect()
      viewer?.dispose()
      pixelEditor?.dispose()
      if (widget) window.turnstile?.remove(widget)
      if (editWidget) window.turnstile?.remove(editWidget)
      current = undefined
      remix = undefined
      remixAttempt = undefined
      publishedPixels = undefined
      reference = undefined
      history.reset()
    },
    { once: true },
  )
  // A reload of the same copy must keep its edits instead of reading it again.
  if (!cloneId || savedDraft?.remix?.sourceId === cloneId) {
    if (savedDraft?.remix)
      el('[data-remix-status]').textContent = remixCopy.hint
    restoreDraft()
  } else void loadCopy()
}
