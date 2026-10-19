// Hex theme (PLAN §5.00, §5.6): importing this module registers the custom
// elements. Colors come from the aspect the app loads (aspects/nuit.css).
import { HexCore } from './core';
import { HexFan } from './fan';
import { HexLight } from './light';
import { HexRow } from './row';
import { HexShutter } from './shutter';
import { HexIcon } from './icon';
import { HexNav } from './nav';
import { HexNest } from './nest';
import { HexSwitch } from './switch';

const elements = {
	'hex-icon': HexIcon,
	'hex-core': HexCore,
	'hex-nav': HexNav,
	'hex-switch': HexSwitch,
	'hex-light': HexLight,
	'hex-shutter': HexShutter,
	'hex-fan': HexFan,
	'hex-row': HexRow,
	'hex-nest': HexNest
};
for (const [tag, element] of Object.entries(elements)) {
	if (!customElements.get(tag)) customElements.define(tag, element);
}

export { CATEGORIES, HexDevice, hexFrame, hexStyles, type HexCategory, type ThingHandle } from './base';
export { HexCore, type HexMode } from './core';
export { HexIcon, iconNames } from './icon';
export { HexNav } from './nav';
export { HexSwitch } from './switch';
export { HexLight, type Member } from './light';
export { HexShutter } from './shutter';
export { HexFan } from './fan';
export { HexRow } from './row';
export { HexNest } from './nest';
export * from './detail';
export * from './geometry';

declare global {
	interface HTMLElementTagNameMap {
		'hex-icon': HexIcon;
		'hex-core': HexCore;
		'hex-nav': HexNav;
		'hex-switch': HexSwitch;
		'hex-light': HexLight;
		'hex-shutter': HexShutter;
		'hex-fan': HexFan;
		'hex-row': HexRow;
		'hex-nest': HexNest;
	}
}
