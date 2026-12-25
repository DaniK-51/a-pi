// A redesign of the session composer's footer row (test code): `ComposerFooterView` replaced through `Components` with
// `replaces`, rendering the built-in row (`BuiltIn`) without where the conversation works, marked as its own.

import { defineFacet } from "@dani-k-51/a-pi-roam/v1";
import { Components, componentOf } from "@dani-k-51/a-pi-roam/v1/web";
import { ComposerFooterView, type ComposerFooterViewProps } from "@dani-k-51/a-pi-roam/v1/web/transcript";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(ComposerFooterView, MyFooter, { replaces: true })]);
});

/** The built-in row, its location left out. */
function MyFooter(props: ComposerFooterViewProps) {
	const { BuiltIn } = props;
	return (
		<>
			<span data-test-my-footer="" hidden />
			<BuiltIn {...props} location={null} />
		</>
	);
}
