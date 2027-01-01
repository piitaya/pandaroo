import { UnstyledButton } from "@mantine/core";
import { IconSearch, IconX } from "@tabler/icons-react";
import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { FilamentSearch } from "../../lib/useFilamentSearch";
import { FadedScroller } from "../FadedScroller";
import classes from "./SearchField.module.css";

export function SearchField({
  search,
  compact = false,
  onFocus,
}: {
  search: FilamentSearch;
  compact?: boolean;
  onFocus?: () => void;
}) {
  const { t } = useTranslation();
  const { terms, text } = search;
  const termsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    termsRef.current?.scrollTo({ left: termsRef.current.scrollWidth });
  }, [terms.length]);

  const keepFocus = (e: MouseEvent) => e.preventDefault();

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && text === "") terms.at(-1)?.remove();
    if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
  };

  return (
    <div className={classes.search} data-compact={compact || undefined}>
      <IconSearch size={18} stroke={1.75} className={classes.searchIcon} />
      <FadedScroller scrollerRef={termsRef} className={classes.terms}>
        {terms.map(({ label, remove }) => (
          <UnstyledButton
            key={label}
            className={classes.term}
            aria-label={t("inventory.remove_term", { term: label })}
            onMouseDown={keepFocus}
            onClick={remove}
          >
            <span className={classes.termLabel}>
              {label}
              <IconX size={14} stroke={2.25} />
            </span>
          </UnstyledButton>
        ))}
        <input
          ref={search.inputRef}
          className={classes.input}
          type="text"
          enterKeyHint="search"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          aria-label={t("inventory.search_label")}
          placeholder={terms.length > 0 ? "" : t("inventory.search")}
          value={text}
          onChange={(e) => search.changeText(e.currentTarget.value)}
          onFocus={onFocus}
          onBlur={search.finishTyping}
          onKeyDown={onKeyDown}
        />
      </FadedScroller>
      {(terms.length > 1 || text !== "") && (
        <UnstyledButton
          className={classes.clear}
          aria-label={t("inventory.clear_search")}
          onMouseDown={keepFocus}
          onClick={search.clearAll}
        >
          <IconX size={18} />
        </UnstyledButton>
      )}
    </div>
  );
}
