import { ethers, network } from "hardhat"
import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"
import { fundAccount } from "../utils/fundAccount"

async function main() {
	const SHIB = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const WETH = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"

	const ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"

	const WHALE = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"

	await network.provider.request({
		method: "hardhat_impersonateAccount",
		params: [WHALE],
	})

	const signer = await ethers.getSigner(WHALE)

	const tokenIn = await ethers.getContractAt("IERC20", SHIB, signer)
	const weth = await ethers.getContractAt("IERC20", WETH, signer)

	const router = await ethers.getContractAt("IUniswapV2Router", ROUTER, signer)

	const factoryAddr = await router.factory()
	const factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddr, signer)

	await fundAccount(await signer.getAddress())
	const owner = await signer.getAddress()

	const AMOUNT_IN = ethers.parseUnits("100000000", 18)

	const BOOTSTRAP_A = ethers.parseUnits("100000000", 18)
	const BOOTSTRAP_B = ethers.parseEther("10")

	await ensurePairAndBootstrap(
		router as any,
		factory as any,
		tokenIn as any,
		weth as any,
		BOOTSTRAP_A,
		BOOTSTRAP_B,
		signer,
	)

	await ensureApproval(tokenIn as any, owner, ROUTER, AMOUNT_IN, signer)

	const path = [SHIB, WETH]

	const amounts = await router.getAmountsOut(AMOUNT_IN, path)

	const amountOutMin = (amounts[1] * 99n) / 100n

	const deadline = Math.floor(Date.now() / 1000) + 600

	const ethBefore = await ethers.provider.getBalance(owner)

	console.log("Swapping tokens for ETH...")

	const tx = await router.swapExactTokensForETH(AMOUNT_IN, amountOutMin, path, owner, deadline)

	await tx.wait()

	const ethAfter = await ethers.provider.getBalance(owner)

	console.log("ETH received:", ethers.formatEther(ethAfter - ethBefore))
}

main().catch((error) => {
	console.error(error)
	process.exitCode = 1
})
