import modelConfig from './ai-models.cjs'

export function selectedSkinDesignModel(): string | null {
  const selection = modelConfig.features?.['skin.design']
  return modelConfig.schema_version === 1 &&
    selection?.profile === 'text.default' &&
    selection.provider === 'meta' &&
    selection.execution_mode === 'realtime' &&
    typeof selection.api_model_id === 'string' &&
    /^[a-z0-9][a-z0-9._-]*$/u.test(selection.api_model_id)
    ? selection.api_model_id
    : null
}

export function resolveMetaSkinDesignModel(model: unknown): string | null {
  const selected = selectedSkinDesignModel()
  // An older Pages deployment or environment can still name the previous model.
  return model === selected || model === 'muse-ember-1.0' ? selected : null
}
