// Story helper: opens the detail of the first device of the story, as a person does:
// « ··· » (Options) unfolds the radial menu, then « Détails ».
import { expect, userEvent, waitFor } from 'storybook/test';

export async function openDetail(canvasElement: HTMLElement, tag: string) {
	const el = canvasElement.querySelector(tag) as HTMLElement & { updateComplete: Promise<unknown> };
	await el.updateComplete;
	const root = el.shadowRoot!;
	await userEvent.click(root.querySelector<HTMLButtonElement>('.handle')!);
	const details = await waitFor(() => {
		const button = [...root.querySelectorAll<HTMLButtonElement>('#radial .hit')].find((b) => b.textContent?.includes('Détails'));
		if (!button) throw new Error('no « Détails » in the radial menu');
		return button;
	});
	await userEvent.click(details);
	await expect(root.querySelector('#detail')).toHaveAttribute('open');
}
