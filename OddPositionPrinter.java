public class OddPositionPrinter {
    /**
     * Prints characters at odd positions in the input string.
     * Positions are 1-based (first character is at position 1).
     * So odd positions are 1, 3, 5, ... which correspond to indices 0, 2, 4, ... in 0-based indexing.
     * 
     * @param input The input string
     */
    public static void printOddPositionCharacters(String input) {
        if (input == null || input.isEmpty()) {
            System.out.println("Input string is empty or null");
            return;
        }
        
        System.out.print("Characters at odd positions: ");
        for (int i = 0; i < input.length(); i += 2) {
            System.out.print(input.charAt(i));
            if (i + 2 < input.length()) {
                System.out.print(", ");
            }
        }
        System.out.println();
    }
    
    public static void main(String[] args) {
        // Example usage:
        printOddPositionCharacters("Hello World"); // Output: H l o W r d
        printOddPositionCharacters("Java");        // Output: J v
        printOddPositionCharacters("A");           // Output: A
        printOddPositionCharacters("");            // Output: Input string is empty or null
    }
}