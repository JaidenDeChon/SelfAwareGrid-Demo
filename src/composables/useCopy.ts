import { ref } from 'vue';

/**
 * Copy-to-clipboard with a short-lived "copied" flag, shared by every copy button on the page so they all
 * confirm the same way and for the same length of time.
 */
export function useCopy (resetMs = 1600) {

    const copied = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function copy (text: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(text);
            copied.value = true;
            clearTimeout(timer);
            timer = setTimeout(() => { copied.value = false; }, resetMs);
        } catch {
            // Clipboard access can be blocked; the text is selectable either way.
        }
    }

    return { copied, copy };
}
