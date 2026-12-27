// Japanese catalog for pi.public-address.

import type { MessagesOf, Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/public-address";

export const catalog = {
	namespace: "pi.public-address",
	locale: "ja",
	messages: {
		kindTitle: "公開アドレス",
		tickRead: "読み取り",
		tickEdit: "編集",
		help: "このA-Piがlocalhost以外で応答するホスト名です。リバースプロキシやトンネルがこのA-Piに転送するホスト名を指定します。",
		hosts: "ホスト名",
		none: "まだありません。",
		add: "追加",
		current: "このページ",
		change: (host: string) => `${host}を変更`,
		remove: (host: string) => `${host}を削除`,
		removeTitle: (host: string) => `${host}を削除しますか？`,
		removeText: "削除後、このホスト名へのリクエストは拒否されます。",
		removeHere:
			"このページはこのホスト名を使っているため、削除するとすぐに動作しなくなります。続けるには、localhostか別のホスト名でA-Piを開いてください。",
		removeAct: "削除",
		editTitle: "ホスト名を変更",
		editText: "変更後、古いホスト名へのリクエストは拒否されます。",
		editHere:
			"このページはこのホスト名を使っているため、変更すると動作しなくなります。続けるには、新しいホスト名でA-Piを開いてください。",
		hostName: "ホスト名",
		save: "保存",
		cancel: "キャンセル",
		others: (hosts: string) => `他のプラグインが許可しているホスト名：${hosts}。`,
		onlyLocal: "他のホスト名へのリクエストは拒否されます。localhostは常に使えます。",
		notHost:
			"ホスト名ではありません。英字、数字、ドット、ハイフンを使い、ポートはコロンの後に指定します（example.com:8443）。",
		already: "すでに一覧にあります。",
		tooMany: "ホスト名は最大32個までです。",
		signInElsewhere: "別のデバイスからサインイン",
		offerHost:
			"リバースプロキシやトンネルがこのA-Piに転送するホスト名をここに追加すると、他のデバイスからそのホスト名でこのA-Piにアクセスできます。",
		offerOpen: "ホスト名を追加",
	} satisfies MessagesOf<typeof messages>,
} satisfies Translation;
