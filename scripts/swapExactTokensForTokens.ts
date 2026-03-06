import { ethers, network } from "hardhat"
import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"

async function main() {
	// const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
	const SHIB_ADDRESS = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const THRESH_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
	const ROUTER_ADDRESS = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"

	const WHALE_ADDRESS = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"
	// const WHALE_ADDRESS = "0xf584f8728b874a6a5c7a8d4d387c9aae9172d621"

	await network.provider.request({
		method: "hardhat_impersonateAccount",
		params: [WHALE_ADDRESS],
	})

	const signer = await ethers.getSigner(WHALE_ADDRESS)

	const AMOUNT_IN = ethers.parseUnits("100", 18) // 100 THRESH
	const BOOTSTRAP_A = ethers.parseUnits("1000", 18) // 1000 THRESH
	const BOOTSTRAP_B = ethers.parseUnits("1000", 18) // 1000 SHIB

	const tokenA = await ethers.getContractAt("IERC20", SHIB_ADDRESS, signer)
	const tokenB = await ethers.getContractAt("IERC20", THRESH_ADDRESS, signer)
	const router = await ethers.getContractAt("IUniswapV2Router", ROUTER_ADDRESS, signer)

	const factoryAddress = await router.factory()
	const factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddress, signer)

	const owner = await signer.getAddress()

	// Verify balances before starting
	const shibBal = await tokenA.balanceOf(owner)
	console.log(`SHIB Balance: ${ethers.formatUnits(shibBal, 18)}`)

	const balanceBefore = await tokenB.balanceOf(owner)

	await ensurePairAndBootstrap(
		router as any,
		factory as any,
		tokenA as any,
		tokenB as any,
		BOOTSTRAP_A,
		BOOTSTRAP_B,
		signer,
	)

	await ensureApproval(tokenA as any, owner, ROUTER_ADDRESS, AMOUNT_IN, signer)

	const path = [SHIB_ADDRESS, THRESH_ADDRESS]
	const amounts = await router.getAmountsOut(AMOUNT_IN, path)
	const amountOutMin = (amounts[1] * 99n) / 100n // 1% slippage

	const deadline = Math.floor(Date.now() / 1000) + 60 * 10

	console.log("Swapping...")

	const tx = await router.swapExactTokensForTokens(AMOUNT_IN, amountOutMin, path, owner, deadline)

	await tx.wait()

	const balanceAfter = await tokenB.balanceOf(owner)

	console.log("--- Results ---")
	console.log("Balance Before (THRESH):", ethers.formatUnits(balanceBefore, 18))
	console.log("Balance After (THRESH):", ethers.formatUnits(balanceAfter, 18))
	console.log("Swap Complete.")
}

main().catch((error) => {
	console.error(error)
	process.exitCode = 1
})
