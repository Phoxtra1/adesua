import { useEffect } from "react";
import { useApp } from "@/lib/store";
import { translatePhrase, type LangCode } from "@/lib/i18n";

/**
 * Runtime interface translation.
 *
 * Adesua renders literal English copy in hundreds of components. Rather than
 * refactoring every screen, this layer swaps the visible text nodes (and the
 * placeholder / title / aria-label attributes) whenever the learner changes the
 * language, and restores the originals when English is selected. New nodes from
 * routing or dialogs are picked up through a MutationObserver.
 */

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA"]);
const ATTRS = ["placeholder", "title", "aria-label"] as const;

const originalText = new WeakMap<Text, string>();
const lastAppliedText = new WeakMap<Text, string>();
const originalAttr = new WeakMap<Element, Record<string, string>>();

function applyToTextNode(node: Text, lang: LangCode) {
  const parent = node.parentElement;
  if (!parent || SKIP_TAGS.has(parent.tagName)) return;
  if (parent.closest("[data-no-translate]")) return;

  const current = node.nodeValue ?? "";
  const previousApplied = lastAppliedText.get(node);

  // React reuses text nodes when state changes (for example, when the reader
  // moves from one chapter to another). Treat a value different from the last
  // translation we applied as fresh source copy instead of restoring the first
  // value ever rendered into that node.
  if (!originalText.has(node) || (previousApplied !== undefined && current !== previousApplied)) {
    originalText.set(node, current);
  }

  const base = originalText.get(node) ?? current;
  if (!base.trim()) return;

  const next = lang === "en" ? base : translatePhrase(lang, base);
  lastAppliedText.set(node, next);
  if (node.nodeValue !== next) node.nodeValue = next;
}

function applyToAttributes(el: Element, lang: LangCode) {
  if (el.closest("[data-no-translate]")) return;
  let store = originalAttr.get(el);
  for (const attr of ATTRS) {
    const current = el.getAttribute(attr);
    if (current === null) continue;
    const base = store?.[attr] ?? current;
    if (!store) {
      store = {};
      originalAttr.set(el, store);
    }
    if (store[attr] === undefined) store[attr] = base;
    const next = lang === "en" ? base : translatePhrase(lang, base);
    if (current !== next) el.setAttribute(attr, next);
  }
}

function walk(root: Node, lang: LangCode) {
  if (root.nodeType === Node.TEXT_NODE) {
    applyToTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;

  const el = root as Element;
  applyToAttributes(el, lang);

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) applyToTextNode(node as Text, lang);
    else applyToAttributes(node as Element, lang);
    node = walker.nextNode();
  }
}

export function TranslationLayer() {
  const language = useApp((s) => s.settings.language);

  useEffect(() => {
    if (typeof document === "undefined" || !language || language === "en") return;
    document.documentElement.lang = language;

    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      if (document.body) {
        frame = requestAnimationFrame(() => walk(document.body, language));
      }
    };

    run();

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData") {
          applyToTextNode(record.target as Text, language);
        } else {
          record.addedNodes.forEach((n) => walk(n, language));
        }
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [language]);

  return null;
}
