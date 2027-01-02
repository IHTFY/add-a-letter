<script>
	import { dev } from '$app/env';
	import { startAppUpdater } from '#lib/appUpdater.js';
	import { onMount } from 'svelte';

	// Shown between asking the new version to take over and the reload that loads it.
	let updating = $state(false);

	onMount(() => {
		if (dev || !('serviceWorker' in navigator)) return;
		return startAppUpdater({
			onUpdating: () => {
				updating = true;
			}
		});
	});
</script>

{#if updating}
	<p
		role="status"
		class="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md bg-foreground px-4 py-2 text-sm text-background shadow-lg"
	>
		Updating to the latest version…
	</p>
{/if}
