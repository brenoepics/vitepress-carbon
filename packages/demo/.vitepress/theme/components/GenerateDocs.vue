<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  generateDocs,
  isModelId,
  parseRepository,
  providers,
  type Provider
} from '../../../../../shared/generate'

const labels = { openai: 'OpenAI', anthropic: 'Anthropic', gemini: 'Gemini' }
const url = ref('')
const repo = computed(() => parseRepository(url.value))
const provider = ref<Provider>('openai')
const model = ref('')
const password = ref<HTMLInputElement>()
const error = ref('')
const progress = ref('')
const download = ref('')
const copied = ref('')
const mode = ref<'browser' | 'cli'>('browser')
const ready = ref(false)
onMounted(() => {
  ready.value = true
})
let controller: AbortController | undefined
const invalidModel = computed(
  () => model.value.trim() && !isModelId(model.value.trim(), provider.value)
)
const command = computed(() => {
  if (!repo.value || invalidModel.value) return ''
  const override = model.value.trim()
  return `pnpm dlx vpcar generate ${repo.value.url} --provider ${provider.value}${override ? ' --model ' + override : ''}`
})

function reset() {
  error.value = ''
  copied.value = ''
  if (download.value) URL.revokeObjectURL(download.value)
  download.value = ''
}

watch([url, model, provider, mode], reset)
watch(provider, () => {
  model.value = ''
  if (password.value) password.value.value = ''
})
onBeforeUnmount(() => {
  controller?.abort()
  reset()
})

async function copyCommand() {
  try {
    await navigator.clipboard.writeText(command.value)
    copied.value = 'Copied'
  } catch {
    copied.value = 'Select the command and copy it manually.'
  }
}

async function submit() {
  if (controller || !password.value || !repo.value || invalidModel.value) return
  reset()
  const key = password.value.value.trim()
  password.value.value = ''
  if (!key) {
    error.value = 'Enter a provider API key.'
    password.value.focus()
    return
  }
  controller = new AbortController()
  const { signal } = controller
  try {
    const files = await generateDocs({
      url: repo.value.url,
      provider: provider.value,
      model: model.value,
      apiKey: key,
      signal,
      onProgress(stage) {
        progress.value =
          stage === 'reading'
            ? 'Reading the repository…'
            : `Drafting pages with ${labels[provider.value]}…`
      }
    })
    const { strToU8, zipSync } = await import('fflate')
    signal.throwIfAborted()
    const entries = Object.entries(files).map(([path, text]) => [
      path,
      strToU8(text)
    ])
    const zip = zipSync(Object.fromEntries(entries))
    download.value = URL.createObjectURL(
      new Blob([new Uint8Array(zip)], { type: 'application/zip' })
    )
  } catch (cause) {
    error.value = signal.aborted
      ? 'Generation cancelled.'
      : cause instanceof Error
        ? cause.message
        : 'Could not generate docs. Try again.'
  } finally {
    controller = undefined
    progress.value = ''
  }
}
</script>

<template>
  <section aria-label="Documentation generator" class="generator">
    <fieldset :disabled="!ready || !!progress">
      <legend class="visually-hidden">Generation method</legend>
      <div class="methods">
        <button
          type="button"
          :aria-pressed="mode === 'browser'"
          @click="mode = 'browser'"
        >
          In browser
        </button>
        <button
          type="button"
          :aria-pressed="mode === 'cli'"
          @click="mode = 'cli'"
        >
          Local CLI
        </button>
      </div>
      <form @submit.prevent="submit">
        <label for="repository">GitHub repository</label>
        <input
          id="repository"
          v-model="url"
          type="url"
          name="repository"
          autocomplete="off"
          spellcheck="false"
          required
          placeholder="https://github.com/owner/repo"
          :aria-invalid="!!url && !repo"
          aria-describedby="repo-help"
        />
        <div id="repo-help" class="hint">
          <span v-if="url && !repo" class="error"
            >Enter a public repository URL without a branch, file or
            query.</span
          >
          <button
            v-else
            type="button"
            class="example"
            @click="url = 'https://github.com/brenoepics/vitepress-carbon'"
          >
            Use vitepress-carbon as an example
          </button>
        </div>
        <div class="pair">
          <div>
            <label for="provider">Provider</label>
            <select id="provider" v-model="provider" name="provider">
              <option v-for="(label, id) in labels" :key="id" :value="id">
                {{ label }}
              </option>
            </select>
          </div>
          <div>
            <label for="model">Model <span>(optional)</span></label>
            <input
              id="model"
              v-model="model"
              name="model"
              autocomplete="off"
              spellcheck="false"
              :placeholder="providers[provider].model"
              :aria-invalid="!!invalidModel"
              aria-describedby="model-help"
            />
            <div v-if="invalidModel" id="model-help" class="hint error">
              Check the model ID. Use letters, numbers, dots, dashes and
              underscores.
              <span v-if="provider === 'openai'"
                >Fine-tuned IDs starting with ft: can include colons.</span
              >
            </div>
          </div>
        </div>
        <template v-if="mode === 'browser'">
          <label for="key">{{ labels[provider] }} API key</label>
          <input
            id="key"
            ref="password"
            type="password"
            autocomplete="off"
            spellcheck="false"
            required
            aria-describedby="key-help"
          />
          <div id="key-help" class="hint">
            Your browser sends your key and public repository details directly
            to {{ labels[provider] }}. Carbon clears the key on submission.
            Provider charges may apply.
          </div>
          <button
            class="primary"
            type="submit"
            :disabled="!!progress || !command"
          >
            Generate docs
          </button>
        </template>
        <template v-else>
          <div class="instructions">
            Set <code>{{ providers[provider].key }}</code> in your terminal,
            then run this command. Your provider may charge for generation.
          </div>
          <div v-if="command" class="command">
            <code>{{ command }}</code>
            <button type="button" @click="copyCommand">Copy command</button>
            <span role="status">{{ copied }}</span>
          </div>
          <div v-else class="hint">
            Enter a valid repository and model above to get the command.
          </div>
        </template>
      </form>
    </fieldset>
    <div v-if="progress" class="status">
      <span role="status">{{ progress }}</span>
      <button type="button" @click="controller?.abort()">Cancel</button>
    </div>
    <div v-if="error" role="alert" class="status error">{{ error }}</div>
    <div v-if="download && repo" class="status" role="status">
      <strong>Project ready</strong>
      <a :href="download" :download="repo.name + '-docs.zip'"
        >Download {{ repo.name }}-docs.zip</a
      >
    </div>
  </section>
</template>

<style scoped>
.generator {
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-nav-control-radius);
  font-size: var(--vp-font-size-sm, 0.875rem);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
fieldset {
  border: none;
  min-width: 0;
}
.methods,
.status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  background: var(--vp-c-bg-soft);
  padding: 0 var(--vp-space-16, 1rem);
  gap: var(--vp-space-16, 1rem);
}
.methods {
  border-bottom: 1px solid var(--vp-c-border);
  border-radius: var(--vp-nav-control-radius) var(--vp-nav-control-radius) 0 0;
}
.methods button {
  padding: var(--vp-space-12, 0.75rem) var(--vp-space-4, 0.25rem);
  border-bottom: 2px solid transparent;
}
.methods button[aria-pressed='true'] {
  border-color: var(--vp-nav-active-indicator, var(--vp-c-brand-1));
  font-weight: 600;
}
form,
.status {
  padding: var(--vp-space-16, 1rem);
}
label {
  display: block;
  margin-bottom: var(--vp-space-6, 0.375rem);
  font-weight: 600;
}
label span,
.hint {
  font-weight: 400;
  color: var(--vp-c-text-2);
}
.hint {
  margin-top: var(--vp-space-4, 0.25rem);
}
.error {
  color: var(--vp-c-danger-1);
}
input,
select,
.primary,
.command button,
.status button {
  display: block;
  font: inherit;
  padding: var(--vp-space-6, 0.375rem) var(--vp-space-12, 0.75rem);
  border-radius: var(--vp-nav-control-radius);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  color: var(--vp-c-text-1);
}
input,
select {
  appearance: auto;
  width: 100%;
  min-width: 0;
  min-height: var(--vp-nav-control-height);
}
input::placeholder {
  color: var(--vp-c-text-2);
}
input[aria-invalid='true'] {
  border-color: var(--vp-c-danger-1);
}
.generator :focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.generator .example {
  color: var(--vp-c-brand-1);
}
.example:hover,
.methods button:hover {
  text-decoration: underline;
}
.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--vp-space-16, 1rem);
  margin: var(--vp-space-16, 1rem) 0;
}
.primary,
.command {
  margin-top: var(--vp-space-16, 1rem);
}
.primary {
  border-color: var(--vp-button-brand-border);
  background-color: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  font-weight: 600;
}
.primary:enabled:hover {
  background-color: var(--vp-button-brand-hover-bg);
}
.primary:disabled {
  opacity: 0.6;
}
.command code {
  display: block;
  white-space: pre-wrap;
}
.command button {
  margin: var(--vp-space-8, 0.5rem) 0;
}
.status {
  justify-content: space-between;
  border-top: 1px solid var(--vp-c-border);
}
</style>
