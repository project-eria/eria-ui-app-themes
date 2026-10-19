import { EriaWidget } from '/_sdk/eria-widgets.js';
import { detailStyles, switchRow } from './detail';

/**
 * On/off row of a detail (rooms of a light group…): follows `on` of its own
 * Thing and invokes `toggle`. Takes the category color of the detail it is in.
 */
export class HexRow extends EriaWidget {
	static styles = detailStyles;

	constructor() {
		super();
		this.property = 'on';
	}

	protected render() {
		const value = this.values.on;
		return switchRow(this.label, value === true, () => this.act('toggle'), this.locked || typeof value !== 'boolean');
	}
}
