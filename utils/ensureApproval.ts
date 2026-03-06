import { BaseContract, Signer } from "ethers"
import { ethers } from "hardhat"

type GenericContract = BaseContract & { [key: string]: any }

export async function ensureApproval(
	token: GenericContract,
	owner: string,
	spender: string,
	amount: bigint,
	signer: Signer,
) {
	const allowance = await token.allowance(owner, spender)

	if (allowance < amount) {
		console.log(`Approving ${spender}...`)
		const tx = await (token.connect(signer) as any).approve(spender, amount, {
			maxFeePerGas: ethers.parseUnits("100", "gwei"),
			maxPriorityFeePerGas: ethers.parseUnits("2", "gwei"),
		})
		await tx.wait()
	}
}
