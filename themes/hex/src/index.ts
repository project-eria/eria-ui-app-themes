// Hex theme (PLAN §5.00, §5.6): importing this module registers the custom
// elements. Colors come from the aspect the app loads (aspects/nuit.css).
import { HexChoice } from './choice';
import { HexAccount } from './account';
import { HexLogo } from './logo';
import { HexClock } from './clock';
import { HexNotices } from './notices';
import { HexToasts } from './toasts';
import { HexPower } from './power';
import { HexReading } from './reading';
import { HexSideCamera } from './side-camera';
import { HexSpark } from './spark';
import { HexWater } from './water';
import { HexWind } from './wind';
import { HexFan } from './fan';
import { HexLight } from './light';
import { HexRow } from './row';
import { HexShutter } from './shutter';
import { HexIcon } from './icon';
import { HexNav } from './nav';
import { HexNavGroup } from './nav-group';
import { HexNest } from './nest';
import { HexPreview } from './preview';
import { HexRoom } from './room';
import { HexSwitch } from './switch';
import { HexButton, HexNumber, HexValue } from './data';
import { HexCamera } from './camera';
import { HexHistory } from './history';
import { HexCameras } from './cameras';

const elements = {
	'hex-icon': HexIcon,
	'hex-logo': HexLogo,
	'hex-account': HexAccount,
	'hex-nav': HexNav,
	'hex-nav-group': HexNavGroup,
	'hex-switch': HexSwitch,
	'hex-value': HexValue,
	'hex-number': HexNumber,
	'hex-button': HexButton,
	'hex-camera': HexCamera,
	'hex-choice': HexChoice,
	'hex-light': HexLight,
	'hex-shutter': HexShutter,
	'hex-fan': HexFan,
	'hex-row': HexRow,
	'hex-nest': HexNest,
	'hex-preview': HexPreview,
	'hex-room': HexRoom,
	'hex-cameras': HexCameras,
	'hex-clock': HexClock,
	'hex-reading': HexReading,
	'hex-power': HexPower,
	'hex-side-camera': HexSideCamera,
	'hex-spark': HexSpark,
	'hex-water': HexWater,
	'hex-wind': HexWind,
	'hex-notices': HexNotices,
	'hex-toasts': HexToasts,
	'hex-history': HexHistory
};
for (const [tag, element] of Object.entries(elements)) {
	if (!customElements.get(tag)) customElements.define(tag, element);
}

export { CATEGORIES, HexDevice, hexFrame, hexStyles, type HexCategory, type ThingHandle } from './base';
export { HexLogo } from './logo';
export { HexAccount, type HexSession } from './account';
export { HexIcon, iconNames } from './icon';
export { HexNav } from './nav';
export { HexNavGroup, type GroupLink } from './nav-group';
export { HexSwitch } from './switch';
export { HexButton, HexNumber, HexValue } from './data';
export { HexCamera, detectedName } from './camera';
export { HexCameras } from './cameras';
export { HexChoice, type HexChoiceItem } from './choice';
export { HexLight, type Member } from './light';
export { HexShutter } from './shutter';
export { HexFan } from './fan';
export { HexRow } from './row';
export { HexNest } from './nest';
export { HexRoom, rooms, type Room, type RoomLayer } from './room';
export { HexPreview } from './preview';
export * from './detail';
export { HexClock } from './clock';
export { HexReading } from './reading';
export { HexPower } from './power';
export { HexSideCamera } from './side-camera';
export { HexSpark } from './spark';
export { HexWater } from './water';
export { HexWind } from './wind';
export { HexNotices } from './notices';
export { NARROW, type SideAlign, type SideShape } from './side';
export * from './geometry';

declare global {
	interface HTMLElementTagNameMap {
		'hex-icon': HexIcon;
		'hex-logo': HexLogo;
		'hex-account': HexAccount;
		'hex-nav': HexNav;
		'hex-nav-group': HexNavGroup;
		'hex-switch': HexSwitch;
		'hex-camera': HexCamera;
		'hex-choice': HexChoice;
		'hex-light': HexLight;
		'hex-shutter': HexShutter;
		'hex-fan': HexFan;
		'hex-row': HexRow;
		'hex-clock': HexClock;
		'hex-reading': HexReading;
		'hex-power': HexPower;
		'hex-side-camera': HexSideCamera;
		'hex-spark': HexSpark;
		'hex-water': HexWater;
		'hex-wind': HexWind;
		'hex-notices': HexNotices;
		'hex-nest': HexNest;
		'hex-room': HexRoom;
		'hex-cameras': HexCameras;
		'hex-preview': HexPreview;
	}
}
