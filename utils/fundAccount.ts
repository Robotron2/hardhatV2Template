import { network } from "hardhat"
export async function fundAccount(address: string) {
	await network.provider.send("hardhat_setBalance", [address, "0x3635C9ADC5DEA00000"])
}
