// Story helper: opens the detail of the first device of the story.
import { expect, userEvent } from 'storybook/test';

export async function openDetail(canvasElement: HTMLElement, tag: string) {
	const el = canvasElement.querySelector(tag) as HTMLElement & { updateComplete: Promise<unknown> };
	await el.updateComplete;
	await userEvent.click(el.shadowRoot!.querySelector<HTMLButtonElement>('.handle')!);
	await expect(el.shadowRoot!.querySelector('dialog')).toHaveAttribute('open');
}
