# Build a tiny random llama-architecture GGUF (gibberish output) to exercise the wllama engine wiring.
import numpy as np, gguf, sys
out = sys.argv[1]
w = gguf.GGUFWriter(out, 'llama')
n_embd, n_layer, n_head, n_ff, n_ctx = 64, 2, 4, 128, 4096
tokens = ['<unk>', '<s>', '</s>'] + [f'<0x{i:02X}>' for i in range(256)]
words = ['▁hello', '▁friend', '▁the', '▁garden', '▁is', '▁nice', '▁happy', '▁cloud', '▁moon', '.', '!', '▁i', '▁like', '▁you']
tokens += words
types = [2, 3, 3] + [6] * 256 + [1] * len(words)
scores = [0.0] * len(tokens)
for i, t in enumerate(tokens):
    if i >= 259: scores[i] = -float(i)
w.add_context_length(n_ctx); w.add_embedding_length(n_embd); w.add_block_count(n_layer); w.add_feed_forward_length(n_ff)
w.add_head_count(n_head); w.add_head_count_kv(n_head); w.add_layer_norm_rms_eps(1e-5); w.add_rope_dimension_count(n_embd // n_head)
w.add_tokenizer_model('llama'); w.add_token_list(tokens); w.add_token_scores(scores); w.add_token_types(types)
w.add_bos_token_id(1); w.add_eos_token_id(2); w.add_unk_token_id(0); w.add_add_bos_token(True)
w.add_chat_template("{% for m in messages %}<s>{{ m['role'] }}: {{ m['content'] }}\n{% endfor %}{% if add_generation_prompt %}assistant:{% endif %}")
rng = np.random.default_rng(0)
V = len(tokens)
def t(name, shape): w.add_tensor(name, (rng.standard_normal(shape) * 0.05).astype(np.float32))
t('token_embd.weight', (V, n_embd)); w.add_tensor('output_norm.weight', np.ones(n_embd, np.float32)); t('output.weight', (V, n_embd))
for i in range(n_layer):
    w.add_tensor(f'blk.{i}.attn_norm.weight', np.ones(n_embd, np.float32))
    for n in ['attn_q', 'attn_k', 'attn_v', 'attn_output']: t(f'blk.{i}.{n}.weight', (n_embd, n_embd))
    w.add_tensor(f'blk.{i}.ffn_norm.weight', np.ones(n_embd, np.float32))
    t(f'blk.{i}.ffn_gate.weight', (n_ff, n_embd)); t(f'blk.{i}.ffn_up.weight', (n_ff, n_embd)); t(f'blk.{i}.ffn_down.weight', (n_embd, n_ff))
w.write_header_to_file(); w.write_kv_data_to_file(); w.write_tensors_to_file(); w.close()
print('ok', out)
