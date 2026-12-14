import type { Language, Order, OrderStatus } from '#lib/types/crm';

export function formatINR(amount: number, indianNumbering = true, symbol = '₹'): string {
	const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
	const locale = indianNumbering ? 'en-IN' : 'en-US';
	return `${symbol}${safe.toLocaleString(locale)}`;
}

export function formatDateTime(
	isoString: string,
	lang: Language = 'gu',
	mode: 'dd/mm/yyyy' | 'relative' = 'relative'
): string {
	const date = new Date(isoString);
	if (Number.isNaN(date.getTime())) return isoString;

	if (mode === 'relative') {
		const diffMs = Date.now() - date.getTime();
		const diffMins = Math.floor(diffMs / 60000);
		if (diffMins >= 0 && diffMins < 60) {
			const mins = Math.max(1, diffMins);
			return lang === 'gu' ? `${mins} મિનિટ પહેલાં` : `${mins}m ago`;
		}
		const diffHours = Math.floor(diffMins / 60);
		if (diffHours >= 1 && diffHours < 24) {
			return lang === 'gu' ? `${diffHours} કલાક પહેલાં` : `${diffHours}h ago`;
		}
		const diffDays = Math.floor(diffHours / 24);
		if (diffDays >= 1 && diffDays <= 3) {
			return lang === 'gu' ? `${diffDays} દિવસ પહેલાં` : `${diffDays}d ago`;
		}
	}

	return new Intl.DateTimeFormat(lang === 'gu' ? 'gu-IN' : 'en-IN', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	}).format(date);
}

export function formatShortDate(isoString: string, lang: Language = 'gu'): string {
	const date = new Date(isoString);
	if (Number.isNaN(date.getTime())) return isoString;
	return new Intl.DateTimeFormat(lang === 'gu' ? 'gu-IN' : 'en-IN', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	}).format(date);
}

export function formatFullAddress(
	address: string,
	city: string,
	state: string,
	pincode: string
): string {
	return [address, city, state && pincode ? `${state} - ${pincode}` : state || pincode]
		.filter(Boolean)
		.join(', ');
}

export function sanitizePhone(mobile: string): string {
	return mobile.replace(/\D/g, '').slice(-10);
}

export function formatPhoneDisplay(mobile: string): string {
	const digits = sanitizePhone(mobile);
	if (digits.length === 10) {
		return `${digits.slice(0, 5)} ${digits.slice(5)}`;
	}
	return mobile;
}

export function buildWhatsAppUrl(
	mobile: string,
	countryCode: string,
	template: string,
	order: Pick<Order, 'orderNumber' | 'customerName' | 'grandTotal' | 'status' | 'productName'>,
	statusLabel: string
): string {
	const digits = sanitizePhone(mobile);
	const cleanCc = countryCode.replace(/\D/g, '') || '91';
	const text = template
		.replaceAll('{orderId}', order.orderNumber)
		.replaceAll('{customerName}', order.customerName)
		.replaceAll('{amount}', formatINR(order.grandTotal))
		.replaceAll('{status}', statusLabel)
		.replaceAll('{product}', order.productName);
	return `https://wa.me/${cleanCc}${digits}?text=${encodeURIComponent(text)}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
	const escapeCell = (val: string | number) => {
		const str = String(val ?? '');
		if (/[",\n\r]/.test(str)) {
			return `"${str.replaceAll('"', '""')}"`;
		}
		return str;
	};
	const csvContent =
		'\uFEFF' +
		[headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
	const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.setAttribute('download', filename);
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function getStatusStyle(status: OrderStatus): {
	bg: string;
	text: string;
	border: string;
	dot: string;
} {
	switch (status) {
		case 'New Order':
			return {
				bg: 'bg-[#3975D7]/10',
				text: 'text-[#3975D7]',
				border: 'border-[#3975D7]/25',
				dot: 'bg-[#3975D7]'
			};
		case 'Confirmed':
			return {
				bg: 'bg-[#8B1E62]/10',
				text: 'text-[#8B1E62]',
				border: 'border-[#8B1E62]/25',
				dot: 'bg-[#8B1E62]'
			};
		case 'Processing':
			return {
				bg: 'bg-[#D69A25]/12',
				text: 'text-[#A67412]',
				border: 'border-[#D69A25]/30',
				dot: 'bg-[#D69A25]'
			};
		case 'Dispatched':
			return {
				bg: 'bg-[#0EA5E9]/10',
				text: 'text-[#0284C7]',
				border: 'border-[#0EA5E9]/25',
				dot: 'bg-[#0EA5E9]'
			};
		case 'Delivered':
			return {
				bg: 'bg-[#168A55]/10',
				text: 'text-[#168A55]',
				border: 'border-[#168A55]/25',
				dot: 'bg-[#168A55]'
			};
		case 'Cancelled':
			return {
				bg: 'bg-[#D64545]/10',
				text: 'text-[#D64545]',
				border: 'border-[#D64545]/25',
				dot: 'bg-[#D64545]'
			};
		case 'Returned':
		default:
			return {
				bg: 'bg-[#697586]/12',
				text: 'text-[#475569]',
				border: 'border-[#697586]/25',
				dot: 'bg-[#697586]'
			};
	}
}
