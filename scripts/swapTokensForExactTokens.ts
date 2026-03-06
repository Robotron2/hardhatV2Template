import { ethers, network } from "hardhat"
import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"

async function main() {
	const SHIB_ADDRESS = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"

	const ROUTER_ADDRESS = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"

	const WHALE_ADDRESS = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"

	await network.provider.request({
		method: "hardhat_impersonateAccount",
		params: [WHALE_ADDRESS],
	})

	const signer = await ethers.getSigner(WHALE_ADDRESS)

	const tokenIn = await ethers.getContractAt("IERC20", SHIB_ADDRESS, signer)
	const tokenOut = await ethers.getContractAt("IERC20", USDC_ADDRESS, signer)

	const router = await ethers.getContractAt("IUniswapV2Router", ROUTER_ADDRESS, signer)

	const factoryAddress = await router.factory()
	const factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddress, signer)

	const owner = await signer.getAddress()

	// Desired output
	const AMOUNT_OUT = ethers.parseUnits("10", 6) // 10 USDC

	const BOOTSTRAP_A = ethers.parseUnits("1000", 18)
	const BOOTSTRAP_B = ethers.parseUnits("1000", 6)

	await ensurePairAndBootstrap(
		router as any,
		factory as any,
		tokenIn as any,
		tokenOut as any,
		BOOTSTRAP_A,
		BOOTSTRAP_B,
		signer,
	)

	const path = [SHIB_ADDRESS, USDC_ADDRESS]

	const amounts = await router.getAmountsIn(AMOUNT_OUT, path)

	const amountInMax = (amounts[0] * 101n) / 100n // 1% slippage buffer

	await ensureApproval(tokenIn as any, owner, ROUTER_ADDRESS, amountInMax, signer)

	const balanceBefore = await tokenOut.balanceOf(owner)

	const deadline = Math.floor(Date.now() / 1000) + 600

	console.log("Executing swapTokensForExactTokens...")

	const tx = await router.swapTokensForExactTokens(AMOUNT_OUT, amountInMax, path, owner, deadline)

	await tx.wait()

	const balanceAfter = await tokenOut.balanceOf(owner)

	console.log("Received:", ethers.formatUnits(balanceAfter - balanceBefore, 6), "USDC")
}

main().catch((error) => {
	console.error(error)
	process.exitCode = 1
})
