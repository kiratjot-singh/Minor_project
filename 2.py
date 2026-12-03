import numpy as np
import matplotlib.pyplot as plt

# Generate uniform random variables
U = np.random.uniform(0, 1, 100000)

# Apply inverse CDF
X = np.sqrt(U)

# Plot histogram
plt.hist(X, bins=50, density=True, alpha=0.7)

# Theoretical PDF
x = np.linspace(0, 1, 100)
plt.plot(x, 2*x, linewidth=2)

plt.xlabel("X")
plt.ylabel("Density")
plt.title("Custom Distribution using Uniform Universality")
plt.show()