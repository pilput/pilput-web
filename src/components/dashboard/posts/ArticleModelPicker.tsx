"use client";

import { useEffect, useId, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { fetchArticleModels, formatModelPrice, type AiModel, type AiModelList } from "@/lib/ai-article";

/** One request per page load; a failed request is retried on the next mount. */
let modelsRequest: Promise<AiModelList> | null = null;

function loadModels(): Promise<AiModelList> {
  modelsRequest ??= fetchArticleModels().catch((error: unknown) => {
    modelsRequest = null;
    throw error;
  });
  return modelsRequest;
}

type ModelsState =
  | { status: "loading" }
  | { status: "ready"; list: AiModelList }
  | { status: "error" };

function useArticleModels(): ModelsState {
  const [state, setState] = useState<ModelsState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    loadModels().then(
      (list) => active && setState({ status: "ready", list }),
      () => active && setState({ status: "error" }),
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}

/** Matches the query against both the display name and the model id. */
function matchesModel(model: AiModel, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || model.name.toLowerCase().includes(q) || model.id.toLowerCase().includes(q);
}

interface ArticleModelPickerProps {
  /** Selected model id; `""` means the backend's default model. */
  value: string;
  onValueChange: (modelId: string) => void;
}

export function ArticleModelPicker({ value, onValueChange }: ArticleModelPickerProps) {
  const inputId = useId();
  const state = useArticleModels();

  const list = state.status === "ready" ? state.list : null;
  const defaultModel = list?.default_model ?? "";
  // A remembered model that OpenRouter no longer lists falls back to the default.
  const selected =
    list?.models.find((model) => model.id === (value || defaultModel)) ?? null;

  const select = (model: AiModel | null) => {
    if (model) onValueChange(model.id === defaultModel ? "" : model.id);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-sm font-semibold text-foreground">
        Model
      </label>
      <Combobox
        items={list?.models ?? []}
        value={selected}
        onValueChange={select}
        itemToStringLabel={(model: AiModel) => model.name}
        isItemEqualToValue={(a: AiModel, b: AiModel) => a.id === b.id}
        filter={matchesModel}
        disabled={!list}
      >
        <ComboboxInput
          id={inputId}
          className="w-full"
          disabled={!list}
          placeholder={
            state.status === "loading"
              ? "Loading models…"
              : defaultModel
                ? `Default (${defaultModel})`
                : "Default model"
          }
        />
        <ComboboxContent>
          <ComboboxEmpty>No models match your search.</ComboboxEmpty>
          <ComboboxList>
            {(model: AiModel) => (
              <ComboboxItem key={model.id} value={model}>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">
                    {model.name}
                    {model.id === defaultModel && (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">default</span>
                    )}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {model.id} · {formatModelPrice(model)}
                  </span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <p className="text-xs text-muted-foreground">
        {state.status === "error"
          ? `Couldn't load the model list. Generating with ${value || "the default model"}.`
          : selected
            ? formatModelPrice(selected)
            : "Search by name or id, e.g. claude, gpt, gemini."}
      </p>
    </div>
  );
}
