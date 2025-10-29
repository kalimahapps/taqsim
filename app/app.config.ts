export default defineAppConfig({
	app: {
		name: 'Taqsim',
		author: 'Abdul Al-Hasany',
		repo: 'https://github.com/kalimahapps/taqsim',
	},
	ui: {
		colors: {
			primary: 'sky',
			secondary: 'purple',
			neutral: 'zinc',
		},
		button: {
			slots: {
				base: 'cursor-pointer',
			},
		},
		formField: {
			slots: {
				root: 'w-full',
				hint: 'text-xs tabular-nums',
				help: 'text-xs mt-1',
				label: 'cursor-pointer',
				container: 'mt-0',
				error: 'mt-1 text-error text-xs',
			},
		},
		input: {
			slots: {
				root: 'w-full',
				base: 'rounded',
			},
			compoundVariants: [
				{
					color: 'primary',
					variant: [
						'outline',
						'subtle',
					],
					class: 'focus-visible:ring-1 focus-visible:ring-none focus-visible:ring-primary',
				},
				{
					color: 'primary',
					highlight: true,
					class: 'ring ring-none ring-primary',
				},
			],
		},
		textarea: {
			slots: {
				root: 'w-full',
				base: 'resize-none',
			},
		},
		switch: {
			slots: {
				base: 'cursor-pointer',
				label: 'cursor-pointer select-none',
	  		},
		},
		popover: {
			slots: {
				arrow: 'fill-default',
			},
		},
		navigationMenu: {
			slots: {
				link: 'cursor-pointer',
			},
		},
		modal: {
			slots: {
				footer: 'justify-end gap-3 w-full',
			},
		},
	},
});
