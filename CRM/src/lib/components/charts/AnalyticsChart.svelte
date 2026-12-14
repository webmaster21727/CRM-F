<script lang="ts">
	import { Chart, registerables, type ChartConfiguration, type ChartType } from 'chart.js';
	import { browser } from '$app/env';

	Chart.register(...registerables);

	interface Props {
		type: ChartType;
		data: ChartConfiguration['data'];
		options?: Record<string, unknown>;
		heightClass?: string;
	}

	let { type, data, options = {}, heightClass = 'h-64' }: Props = $props();

	let canvasEl = $state<HTMLCanvasElement | null>(null);

	$effect(() => {
		if (!browser || !canvasEl) return;

		const snapshotData = JSON.parse(JSON.stringify(data));
		const snapshotOptions = JSON.parse(JSON.stringify(options));

		const chart = new Chart(canvasEl, {
			type,
			data: snapshotData,
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						labels: {
							font: {
								family: "'Inter', 'Noto Sans Gujarati', sans-serif",
								size: 12
							},
							color: '#697586',
							usePointStyle: true,
							boxWidth: 8
						}
					},
					tooltip: {
						backgroundColor: '#17243A',
						titleFont: { family: "'Inter', 'Noto Sans Gujarati', sans-serif", size: 12 },
						bodyFont: { family: "'Inter', 'Noto Sans Gujarati', sans-serif", size: 12 },
						padding: 10,
						cornerRadius: 8
					}
				},
				...snapshotOptions
			}
		});

		return () => {
			chart.destroy();
		};
	});
</script>

<div class="relative w-full {heightClass}">
	<canvas bind:this={canvasEl}></canvas>
</div>
