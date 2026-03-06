import { BaseContract, Signer, ZeroAddress } from "ethers"
import { ethers } from "hardhat"
import { ensureApproval } from "./ensureApproval"

type GenericContract = BaseContract & { [key: string]: any }

export async function ensurePairAndBootstrap(
	router: GenericContract,
	factory: GenericContract,
	tokenA: GenericContract,
	tokenB: GenericContract,
	bootstrapAmountA: bigint,
	bootstrapAmountB: bigint,
	signer: Signer,
) {
	const owner = await signer.getAddress()

	let pairAddress = await factory.getPair(tokenA.target, tokenB.target)

	if (pairAddress === ZeroAddress) {
		console.log("Pair does not exist. Bootstrapping liquidity...")

		await ensureApproval(tokenA as any, owner, router.target as string, bootstrapAmountA, signer)
		await ensureApproval(tokenB as any, owner, router.target as string, bootstrapAmountB, signer)

		const deadline = Math.floor(Date.now() / 1000) + 60 * 10

		const tx = await router.addLiquidity(
			tokenA.target,
			tokenB.target,
			bootstrapAmountA,
			bootstrapAmountB,
			0,
			0,
			owner,
			deadline,
		)

		await tx.wait()
		pairAddress = await factory.getPair(tokenA.target, tokenB.target)
	}

	const pair = await ethers.getContractAt("IUniswapV2Pair", pairAddress, signer)

	const reserves = await pair.getReserves()

	if (reserves[0] === 0n || reserves[1] === 0n) {
		console.log("Pair exists but no liquidity. Adding bootstrap liquidity...")

		await ensureApproval(tokenA as any, owner, router.target as string, bootstrapAmountA, signer)
		await ensureApproval(tokenB as any, owner, router.target as string, bootstrapAmountB, signer)

		const deadline = Math.floor(Date.now() / 1000) + 60 * 10

		const tx = await router.addLiquidity(
			tokenA.target,
			tokenB.target,
			bootstrapAmountA,
			bootstrapAmountB,
			0,
			0,
			owner,
			deadline,
		)

		await tx.wait()
	}

	console.log("Pair ready.")
}
