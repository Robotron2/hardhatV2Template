import { BaseContract, Signer } from "ethers"

export async function ensureApproval<T extends BaseContract>(
	token: T,
	owner: string,
	spender: string,
	amount: bigint,
	signer: Signer,
) {
	const allowance = await (token as any).allowance(owner, spender)

	if (allowance < amount) {
		console.log(`Approving ${spender}...`)
		const tx = await (token as any).connect(signer).approve(spender, amount)
		await tx.wait()
	}
}
