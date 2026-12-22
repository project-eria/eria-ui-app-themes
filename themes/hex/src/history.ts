// « Historique » of a device's detail (mockup "Historique dans les détails"):
// the values service-history recorded for its properties, as a chart, a
// summary sentence and a table. A counter (index) shows what was used per
// hour / day / week as bars; a gauge (temperature, power) its average as a
// line in its min–max band; an angle (wind direction) its mean as points, since a
// line would cross the chart between 350° and 10°. Shown only when at least one property is recorded
// and the person may read it (service-history checks their rights).
import Highcharts from 'highcharts/esm/highcharts.js';
import 'highcharts/esm/highcharts-more.js'; // arearange (the min–max band)
import { LitElement, css, getLocale, html, nothing, propertyName, type HistorySeries, type PropertyValues } from '/_sdk/eria-widgets.js';
import type { ThingHandle } from './base';
import { mostOften, sector } from './compass';
import { detailStyles } from './detail';
import { t } from './i18n';
import { range, type Period } from './period';
import { formatNumber, withUnit } from './side';

/** Wh are shown as kWh (Linky), m/s as km/h (the wind); other units as they come. */
export function scaled(unit: string): { unit: string; factor: number } {
	if (unit === 'm/s') return { unit: 'km/h', factor: 1 / 3.6 };
	// ponytail: always kilo, as the house's meter; a small appliance in W would read « 0,06 kW ».
	return ['Wh', 'W', 'VA'].includes(unit) ? { unit: `k${unit}`, factor: 1000 } : { unit, factor: 1 };
}

export class HexHistory extends LitElement {
	static properties = {
		thing: { attribute: false },
		properties: { attribute: false },
		schemas: { attribute: false },
		recorded: { state: true },
		chosen: { state: true },
		period: {},
		back: { state: true },
		series: { state: true },
		previous: { state: true },
		table: { state: true },
		failed: { state: true }
	};

	declare thing?: ThingHandle;
	/** The properties the widget shows; those recorded are offered. */
	declare properties: string[];
	/** Their schemas (unit, title), by name. */
	declare schemas: Record<string, { unit?: string; title?: string }>;
	declare recorded: string[];
	declare chosen: string;
	/** The period shown first (« 7 j » by default; the side readings start on « 24 h »). */
	declare period: Period;
	declare back: number;
	declare series?: HistorySeries;
	/** Counter: what was used in the period before (for « +8 % »). */
	declare previous?: number;
	declare table: boolean;
	declare failed: boolean;

	#chart?: Highcharts.Chart;
	#resize = new ResizeObserver(() => this.#draw());
	#load = 0; // the latest load: an older answer is dropped

	constructor() {
		super();
		this.properties = [];
		this.schemas = {};
		this.recorded = [];
		this.chosen = '';
		this.period = 'week';
		this.back = 0;
		this.table = false;
		this.failed = false;
	}

	static styles = [
		detailStyles,
		css`
			:host {
				display: block;
			}
			section {
				display: flex;
				flex-direction: column;
				gap: 0.9rem;
				padding: 1rem;
				border: 1px solid var(--eria-hex-edge, GrayText);
				border-radius: 1rem;
			}
			h3 {
				margin: 0;
				font-size: 1.15rem;
			}
			.seg.periods {
				grid-template-columns: repeat(4, minmax(0, 1fr));
			}
			.nav {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 0.5rem;
				font-weight: 600;
				font-variant-numeric: tabular-nums;
			}
			.nav .btn {
				padding: 0;
				inline-size: 2.75rem;
				justify-content: center;
			}
			.sum {
				margin: 0;
				line-height: 1.5;
			}
			.sum strong {
				font-variant-numeric: tabular-nums;
			}
			.chart {
				block-size: 15rem;
			}
			.legend {
				display: flex;
				flex-wrap: wrap;
				gap: 0.4rem 1rem;
				margin: 0;
				color: var(--eria-muted, GrayText);
				font-size: 0.9rem;
			}
			.legend i {
				display: inline-block;
				inline-size: 0.9rem;
				block-size: 0.9rem;
				margin-inline-end: 0.4rem;
				vertical-align: -0.1rem;
				border-radius: 0.2rem;
				background: var(--cat);
			}
			.legend i.band {
				background: color-mix(in oklab, var(--cat) 30%, transparent);
			}
			.legend i.now {
				background: none;
				border: 2px dashed var(--cat);
				box-sizing: border-box;
			}
			.legend i.dot {
				inline-size: 0.6rem;
				block-size: 0.6rem;
				vertical-align: 0;
				border-radius: 50%;
			}
			.legend i.line {
				block-size: 3px;
				vertical-align: 0.2rem;
			}
			.rows {
				max-block-size: 16rem;
				overflow: auto;
				border: 1px solid var(--eria-hex-edge, GrayText);
				border-radius: 0.6rem;
			}
			table {
				inline-size: 100%;
				border-collapse: collapse;
				font-variant-numeric: tabular-nums;
			}
			caption {
				position: absolute;
				inline-size: 1px;
				block-size: 1px;
				overflow: hidden;
				clip-path: inset(50%);
			}
			th,
			td {
				padding: 0.45rem 0.7rem;
				text-align: end;
			}
			th:first-child {
				text-align: start;
			}
			thead th {
				position: sticky;
				inset-block-start: 0;
				background: var(--eria-hex-surface, Canvas);
				color: var(--eria-muted, GrayText);
			}
			tbody tr {
				border-block-start: 1px solid var(--eria-hex-edge, GrayText);
			}
		`
	];

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#resize.disconnect();
		this.#chart?.destroy();
		this.#chart = undefined;
	}

	#asked = ''; // the Thing and properties last looked up (the widget gives new arrays each render)

	protected willUpdate(changed: PropertyValues<this>) {
		const asked = `${this.thing?.id} ${this.properties.join()}`;
		if (asked !== this.#asked) {
			this.#asked = asked;
			void this.#discover();
		}
		// The detail widens its column for the chart.
		if (changed.has('recorded')) {
			this.toggleAttribute('shown', this.recorded.length > 0);
			// A side reading becomes a button only when it has a history to show.
			this.dispatchEvent(new Event('shown'));
		}
	}

	protected updated(changed: PropertyValues<this>) {
		const box = this.renderRoot.querySelector<HTMLElement>('.chart');
		if (box) this.#resize.observe(box);
		if (changed.has('series') || changed.has('table')) this.#draw();
	}

	/** Which of the properties are recorded and readable; none: nothing is shown. */
	async #discover() {
		const all = await this.thing?.recorded?.().catch((): string[] => []);
		this.recorded = this.properties.filter((p) => all?.includes(p));
		if (!this.recorded.includes(this.chosen)) this.chosen = this.recorded[0] ?? '';
		if (this.chosen) void this.#fetch();
	}

	async #fetch() {
		const load = ++this.#load;
		const w = range(this.period, this.back);
		try {
			const [s] = (await this.thing!.history!([this.chosen], w.from, w.to, w.maxPoints)) ?? [];
			const gauge = s && s.kind !== 'counter' && w.gauge;
			const got = gauge ? ((await this.thing!.history!([this.chosen], w.from, w.to, w.gauge as number)) ?? [])[0] : s;
			// A counter is compared with the same span just before.
			let previous: number | undefined;
			if (got?.kind === 'counter') {
				const p = range(this.period, this.back + 1);
				const [before] = (await this.thing!.history!([this.chosen], p.from, p.to, p.maxPoints)) ?? [];
				previous = before?.points?.length ? before.points.reduce((n, r) => n + r[2], 0) : undefined;
			}
			if (load !== this.#load) return;
			this.series = got?.refused ? undefined : got;
			this.previous = previous;
			this.failed = false;
		} catch {
			if (load === this.#load) this.failed = true;
		}
	}

	#choose(o: { chosen?: string; period?: Period; back?: number }) {
		Object.assign(this, o);
		void this.#fetch();
	}

	#unit() {
		return scaled(this.schemas[this.chosen]?.unit ?? '');
	}

	#name(p: string) {
		return this.schemas[p]?.title || propertyName(p);
	}

	#fmt(v: number, digits = 1) {
		if (this.series?.kind === 'angle') return `${this.#winds()[sector(v)]} (${formatNumber(v, 0)}°)`;
		const { unit, factor } = this.#unit();
		return withUnit(formatNumber(v / factor, digits), unit);
	}

	/** The eight winds, from the north clockwise. */
	#winds() {
		return t('histWinds').split(' ');
	}

	/** The time of a bucket: an hour for « 24 h », a day otherwise. */
	#when(t: number) {
		const opts: Intl.DateTimeFormatOptions =
			this.period === 'day' ? { hour: 'numeric', minute: '2-digit' } : { weekday: 'short', day: 'numeric', month: 'short' };
		return new Intl.DateTimeFormat(getLocale(), opts).format(new Date(t * 1000));
	}

	#label() {
		if (this.period === 'day' && this.back === 0) return t('histLast24');
		const w = range(this.period, this.back);
		const f = new Intl.DateTimeFormat(getLocale(), { day: 'numeric', month: 'short', ...(this.period === 'year' ? { year: 'numeric' } : {}) });
		return this.period === 'day' ? `${this.#when(w.from)} – ${this.#when(w.to)}` : f.formatRange(new Date(w.from * 1000), new Date((w.end - 1) * 1000));
	}

	/** The sentence above the chart, also the chart's text alternative. */
	#summary(): { text: TemplateLike; alt: string } | undefined {
		const rows = this.series?.points ?? [];
		if (!rows.length) return undefined;
		if (this.series!.kind === 'counter') {
			const total = rows.reduce((n, r) => n + r[2], 0);
			const change = this.previous ? Math.round(((total - this.previous) / this.previous) * 100) : undefined;
			const most = rows.reduce((a, r) => (r[2] > a[2] ? r : a));
			const vs = change === undefined ? '' : t('histVs', { change: `${change > 0 ? '+' : ''}${change} %` });
			return {
				text: html`<strong>${this.#fmt(total)}</strong> ${t('histOver')}${vs ? html` · ${vs}` : nothing}`,
				alt: t('histUsedAlt', { name: this.#name(this.chosen), total: this.#fmt(total), most: this.#when(most[0]), max: this.#fmt(most[2]) })
			};
		}
		if (this.series!.kind === 'angle') {
			const top = this.#winds()[mostOften(rows.map((r) => r[1]))];
			return { text: html`${t('histMostOften')} <strong>${top}</strong>`, alt: t('histAngleAlt', { name: this.#name(this.chosen), top }) };
		}
		const min = Math.min(...rows.map((r) => r[1]));
		const max = Math.max(...rows.map((r) => r[2]));
		// ponytail: mean of the buckets' means, exact enough for equal buckets.
		const avg = rows.reduce((n, r) => n + r[3], 0) / rows.length;
		const top = rows.reduce((a, r) => (r[2] > a[2] ? r : a));
		return {
			text: html`${t('histMin')} <strong>${this.#fmt(min)}</strong> · ${t('histMax')} <strong>${this.#fmt(max)}</strong> · ${t('histAvg')}
				<strong>${this.#fmt(avg)}</strong>`,
			alt: t('histGaugeAlt', { name: this.#name(this.chosen), min: this.#fmt(min), max: this.#fmt(max), top: this.#when(top[0]) })
		};
	}

	/** The chart: drawn once the box has a size (the dialog may still be closed), redrawn on resize. */
	#draw() {
		const box = this.renderRoot.querySelector<HTMLElement>('.chart');
		const rows = this.series?.points ?? [];
		if (!box || !rows.length || box.clientWidth === 0) return;
		const css = getComputedStyle(this);
		const color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
		const cat = color('--cat', '#f2b84b');
		const ink = color('--eria-ink', '#e8edf5');
		const muted = color('--eria-muted', '#a9b5ca');
		const edge = color('--eria-hex-edge', '#3a4a66');
		const { factor } = this.#unit();
		const ms = (r: number[]) => r[0] * 1000;
		const w = range(this.period, this.back);
		const partial = w.to < w.end; // the last bucket is still going on
		const counter = this.series!.kind === 'counter';
		const angle = this.series!.kind === 'angle';
		const winds = this.#winds();
		const series: Highcharts.SeriesOptionsType[] = counter
			? [
					{
						type: 'column',
						name: this.#name(this.chosen),
						data: rows.map((r, i) =>
							partial && i === rows.length - 1
								? { x: ms(r), y: r[2] / factor, color: 'transparent', borderColor: cat, borderWidth: 2, dashStyle: 'Dash' }
								: { x: ms(r), y: r[2] / factor }
						),
						color: cat,
						borderRadius: 4,
						borderWidth: 0
					}
				]
			: angle
				? [
						// A line without its stroke: unlike a scatter, it shares the tooltip of the others.
						{
							type: 'line',
							name: t('histAvg'),
							data: rows.map((r) => [ms(r), r[1]]),
							color: cat,
							lineWidth: 0,
							marker: { enabled: true, symbol: 'circle', radius: 4 },
							states: { hover: { lineWidthPlus: 0 } }
						}
					]
				: [
						{ type: 'arearange', name: t('histBand'), data: rows.map((r) => [ms(r), r[1] / factor, r[2] / factor]), color: cat, fillOpacity: 0.25, lineWidth: 0 },
						{ type: 'line', name: t('histAvg'), data: rows.map((r) => [ms(r), r[3] / factor]), color: cat, lineWidth: 3, marker: { enabled: false } }
					];
		const tip = (ctx: unknown) => this.#tip(ctx);
		const options: Highcharts.Options = {
			chart: { backgroundColor: 'transparent', style: { fontFamily: 'inherit' }, spacing: [8, 4, 4, 4], animation: false },
			// The module is left out for now; the summary, role="img" and the table stand in.
			accessibility: { enabled: false },
			credits: { enabled: false },
			title: { text: undefined },
			legend: { enabled: false },
			// Dates and numbers in the app's language and the terminal's time zone.
			lang: { locale: getLocale() },
			time: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
			xAxis: {
				type: 'datetime',
				lineColor: edge,
				tickColor: edge,
				labels: { style: { color: muted, fontSize: '0.8rem' } }
			},
			yAxis: {
				title: { text: undefined },
				gridLineColor: edge,
				min: counter || angle ? 0 : undefined,
				max: angle ? 360 : undefined,
				tickPositions: angle ? [0, 90, 180, 270, 360] : undefined,
				labels: {
					style: { color: muted, fontSize: '0.8rem' },
					formatter: function () {
						return angle ? winds[sector(Number(this.value))] : this.axis.defaultLabelFormatter.call(this);
					}
				}
			},
			tooltip: {
				shared: true,
				backgroundColor: ink,
				borderWidth: 0,
				style: { color: color('--eria-bg', '#0f1626') },
				// Our own text, with the same formats as the summary (`this`: Highcharts' context).
				formatter: function () {
					return tip(this);
				}
			},
			plotOptions: { series: { animation: false, states: { inactive: { opacity: 1 } } }, column: { pointPadding: 0.08, groupPadding: 0.05 } },
			series
		};
		// An empty period removes the box: a new one needs a new chart.
		if (this.#chart && !box.contains(this.#chart.container)) {
			this.#chart.destroy();
			this.#chart = undefined;
		}
		if (this.#chart) {
			this.#chart.update(options, true, true, false);
			this.#chart.reflow();
		} else {
			this.#chart = Highcharts.chart(box, options);
		}
	}

	#tip(ctx: unknown): string {
		const c = ctx as { x?: number; points?: { y?: number; point: { low?: number; high?: number; x: number } }[] };
		const x = c.points?.[0]?.point.x ?? c.x ?? 0;
		const parts = (c.points ?? []).map((p) =>
			p.point.low !== undefined ? `${this.#fmt(p.point.low * this.#unit().factor)} – ${this.#fmt(p.point.high! * this.#unit().factor)}` : this.#fmt((p.y ?? 0) * this.#unit().factor)
		);
		return `<span>${this.#when(x / 1000)}</span><br><b>${parts.reverse().join(' · ')}</b>`;
	}

	protected render() {
		if (!this.recorded.length) return nothing;
		const sum = this.#summary();
		const rows = this.series?.points ?? [];
		const kind = this.series?.kind;
		const periods: [Period, string][] = [
			['day', t('hist24h')],
			['week', t('hist7d')],
			['month', t('hist30d')],
			['year', t('hist1y')]
		];
		return html`<section aria-labelledby="hist-title">
			<h3 id="hist-title">${t('history')}</h3>
			${this.recorded.length > 1
				? html`<div class="seg" role="group" aria-label=${t('value')}>
						${this.recorded.map(
							(p) =>
								html`<button class="chip" aria-pressed=${String(p === this.chosen)} @click=${() => this.#choose({ chosen: p })}>${this.#name(p)}</button>`
						)}
					</div>`
				: nothing}
			<div class="seg periods" role="group" aria-label=${t('histPeriod')}>
				${periods.map(
					([p, label]) =>
						html`<button class="chip" aria-pressed=${String(p === this.period)} @click=${() => this.#choose({ period: p, back: 0 })}>${label}</button>`
				)}
			</div>
			<div class="nav">
				<button class="btn" aria-label=${t('histEarlier')} @click=${() => this.#choose({ back: this.back + 1 })}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
				</button>
				<span aria-live="polite">${this.#label()}</span>
				<button class="btn" aria-label=${t('histLater')} ?disabled=${this.back === 0} @click=${() => this.#choose({ back: this.back - 1 })}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
				</button>
			</div>
			${this.failed
				? html`<p class="sum">${t('histFailed')}</p>`
				: sum
					? html`<p class="sum">${sum.text}</p>
							<div class="chart" role="img" aria-label=${sum.alt}></div>
							<p class="legend" aria-hidden="true">
								${kind === 'counter'
									? html`<span><i></i>${t('histFull')}</span><span><i class="now"></i>${t('histNow')}</span>`
									: kind === 'angle'
										? html`<span><i class="dot"></i>${t('histAvg')}</span>`
										: html`<span><i class="line"></i>${t('histAvg')}</span><span><i class="band"></i>${t('histBand')}</span>`}
							</p>
							<button class="btn" aria-expanded=${String(this.table)} aria-controls="rows" @click=${() => (this.table = !this.table)}>
								${this.table ? t('histHideTable') : t('histShowTable')}
							</button>
							${this.table ? this.#table(rows, kind) : nothing}`
					: html`<p class="sum">${t('histEmpty')}</p>`}
		</section>`;
	}

	#table(rows: number[][], kind: HistorySeries['kind']) {
		// Each column: its title and where its value is in a row.
		const columns: [string, number][] =
			kind === 'counter'
				? [[t('histUsed'), 2], [t('histIndex'), 1]]
				: kind === 'angle'
					? [[t('histAvg'), 1]]
					: [[t('histMin'), 1], [t('histAvg'), 3], [t('histMax'), 2]];
		return html`<div class="rows" id="rows">
			<table>
				<caption>
					${this.#name(this.chosen)} · ${this.#label()}
				</caption>
				<thead>
					<tr>
						<th scope="col">${t('histWhen')}</th>
						${columns.map(([h]) => html`<th scope="col">${h}</th>`)}
					</tr>
				</thead>
				<tbody>
					${[...rows].reverse().map(
						(r) =>
							html`<tr>
								<th scope="row">${this.#when(r[0])}</th>
								${columns.map(([, i]) => html`<td>${this.#fmt(r[i])}</td>`)}
							</tr>`
					)}
				</tbody>
			</table>
		</div>`;
	}
}

type TemplateLike = ReturnType<typeof html>;
