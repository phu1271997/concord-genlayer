# v0.2.16
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
from genlayer import *
import json

class Contract(gl.Contract):
    negotiations: TreeMap[str, str]
    round_limit: u256

    def __init__(self):
        self.round_limit = u256(8)

    @gl.public.write
    def create_negotiation(self, neg_id: str, buyer_mandate: str,
                           seller_mandate: str, reference_url: str) -> str:
        state = {
            "id": neg_id,
            "buyer_mandate": buyer_mandate,
            "seller_mandate": seller_mandate,
            "reference_url": reference_url,
            "turn": "BUYER",
            "status": "ACTIVE",
            "rounds": [],
            "final_terms": None,
        }
        blob = json.dumps(state)
        self.negotiations[neg_id] = blob
        return blob

    @gl.public.write
    def negotiate_round(self, neg_id: str) -> str:
        if neg_id not in self.negotiations:
            return "{}"
        
        state = json.loads(self.negotiations[neg_id])
        if state["status"] != "ACTIVE":
            return json.dumps(state)

        party = state["turn"]
        mandate = state["buyer_mandate"] if party == "BUYER" else state["seller_mandate"]
        ref_url = state["reference_url"]
        history = json.dumps(state["rounds"])

        def leader_fn():
            market_ctx = ""
            if ref_url and ref_url.strip():
                try:
                    market_ctx = gl.nondet.web.render(ref_url, mode="text")
                except Exception as e:
                    market_ctx = f"Error rendering URL: {str(e)}"
            
            task = (
                f"Ban la tac nhan dam phan dai dien cho ben {party}.\n"
                f"MANDATE (muc tieu + rang buoc): {mandate}\n"
                f"LICH SU CAC VONG TRUOC (JSON): {history}\n"
                f"DU LIEU THI TRUONG THAM CHIEU (trich tu web): {market_ctx[:2000]}\n"
                "Hay dua ra nuoc di tiep theo. Neu de nghi gan nhat cua doi phuong "
                "da thoa man mandate cua ban, hay ACCEPT. Neu bat dong hoan toan khong the hoa giai, hay REJECT. "
                "Neu muon tiep tuc dam phan, hay dua ra de nghi moi (OFFER).\n"
                "CHI tra ve JSON dung dinh dang sau:\n"
                '{"action": "OFFER" | "ACCEPT" | "REJECT", "terms": {}, "message": "ly do ngan gon"}'
            )
            return gl.nondet.exec_prompt(task, response_format="json")

        def validator_fn(leader_result) -> bool:
            return isinstance(leader_result, gl.vm.Return)

        result = gl.vm.run_nondet_unsafe(leader_fn, validator_fn)
        
        # Parse output safely
        offer = None
        if isinstance(result, str):
            try:
                offer = json.loads(result)
            except Exception:
                pass
        else:
            offer = result

        # Ensure we have a valid dictionary representation
        if not isinstance(offer, dict):
            offer = {
                "action": "OFFER",
                "terms": {},
                "message": f"Failed to parse LLM decision. Raw response: {str(result)}"
            }

        action = offer.get("action", "OFFER")
        terms = offer.get("terms", {})
        message = offer.get("message", "")

        # ===== deterministic state update =====
        round_entry = {
            "party": party,
            "action": action,
            "terms": terms,
            "message": message
        }
        state["rounds"].append(round_entry)

        if action == "ACCEPT":
            state["status"] = "DEAL"
            state["final_terms"] = terms
        elif action == "REJECT":
            state["status"] = "BROKEN"
        else:
            # Shift turns and check for timeout
            state["turn"] = "SELLER" if party == "BUYER" else "BUYER"
            if len(state["rounds"]) >= int(self.round_limit):
                state["status"] = "TIMEOUT"

        blob = json.dumps(state)
        self.negotiations[neg_id] = blob
        return blob

    @gl.public.view
    def get_negotiation(self, neg_id: str) -> str:
        if neg_id not in self.negotiations:
            return "{}"
        return self.negotiations[neg_id]
