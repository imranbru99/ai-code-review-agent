"use client";

import { useState } from "react";
import { createReview } from "@/app/actions/reviews";
import { SubmitButton } from "@/components/submit-button";
import { LANGUAGES, languageFromFilename } from "@/lib/languages";
import { buttonClass, hintClass, inputClass, labelClass } from "@/lib/styles";

export function ReviewComposer({
  repositories,
}: {
  repositories: { id: string; name: string; language: string }[];
}) {
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState("typescript");
  const [fileNote, setFileNote] = useState("");

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 100 * 1024) {
      setFileNote("That file is over 100 KB. Paste a smaller snippet.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSource(String(reader.result ?? ""));
      setLanguage(languageFromFilename(file.name));
      setFileNote(`Loaded ${file.name}.`);
    };
    reader.readAsText(file);
  }

  return (
    <form action={createReview} className="panel space-y-4 p-5">
      <div className="space-y-1">
        <label className={labelClass} htmlFor="title">
          Title
        </label>
        <input id="title" name="title" required maxLength={140} className={inputClass} placeholder="Billing webhook handler" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <label className={labelClass} htmlFor="language">
            Language
          </label>
          <select id="language" name="language" value={language} onChange={(event) => setLanguage(event.target.value)} className={inputClass}>
            {LANGUAGES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className={labelClass} htmlFor="repositoryId">
            Repository
          </label>
          <select id="repositoryId" name="repositoryId" className={inputClass} defaultValue="">
            <option value="">None</option>
            {repositories.map((repository) => (
              <option key={repository.id} value={repository.id}>
                {repository.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label className={labelClass} htmlFor="snippetFile">
          Upload a text file
        </label>
        <input
          id="snippetFile"
          type="file"
          accept=".ts,.tsx,.js,.jsx,.py,.go,.java,.cs,.rb,.txt,.md,.json,text/plain"
          onChange={onFile}
          className="block w-full text-sm"
        />
        <p className={hintClass}>100 KB maximum. The text is submitted with the review. The file itself is not stored.</p>
        {fileNote ? <p className={hintClass}>{fileNote}</p> : null}
      </div>
      <div className="space-y-1">
        <label className={labelClass} htmlFor="sourceText">
          Snippet
        </label>
        <textarea
          id="sourceText"
          name="sourceText"
          required
          value={source}
          onChange={(event) => setSource(event.target.value)}
          rows={16}
          maxLength={100000}
          className={`${inputClass} font-mono text-xs`}
          placeholder="Paste the function you want read."
        />
      </div>
      <SubmitButton className={buttonClass} pendingLabel="Queuing">
        Queue review
      </SubmitButton>
    </form>
  );
}
